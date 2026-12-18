import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CONTINENTS, getFlagEmoji, getCountryName } from '../../config/continentalData';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { glass } from '../../styles/glass';

const KpiCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string; delay: number }> = ({ title, value, icon, color, delay }) => (
  <div className="stat-card" style={{ ...glass.card, ...glass.slideIn(delay) }}>
    <div style={glass.glow(color)} />
    <div style={{ padding: 12, borderRadius: 14, background: `${color}15`, color, display: 'inline-flex' }}>{icon}</div>
    <div style={{ fontSize: 32, fontWeight: 800, color, marginTop: 16, letterSpacing: '-1px' }}>{value}</div>
    <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: 6 }}>{title}</div>
  </div>
);

export const ContinentalDashboard: React.FC = () => {
  const [stats, setStats] = useState({ continents: 7, countries: 0, categories: 0, questions: 0, activeCountries: 0, inactiveCountries: 0, publishedQuestions: 0, draftQuestions: 0 });
  const [chartData, setChartData] = useState<any[]>([]);
  const [topCountries, setTopCountries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [qSnap, cSnap] = await Promise.all([
        getDocs(collection(db, 'questions')).catch(() => ({ docs: [] })),
        getDocs(collection(db, 'categories')).catch(() => ({ docs: [] })),
      ]);

      const questions = qSnap.docs.map(d => d.data());
      const continental = questions.filter(q => q.continentId || q.countryId);
      const standard = questions.filter(q => !q.continentId && !q.countryId);

      // Count by continent
      const byContinent: Record<string, number> = {};
      const byCountry: Record<string, number> = {};
      CONTINENTS.forEach(c => { byContinent[c.id] = 0; });

      continental.forEach(q => {
        if (q.continentId && byContinent[q.continentId] !== undefined) byContinent[q.continentId]++;
        if (q.countryId) byCountry[q.countryId] = (byCountry[q.countryId] || 0) + 1;
      });

      const uniqueCountries = new Set(continental.map(q => q.countryId).filter(Boolean));

      setStats({
        continents: 7,
        countries: uniqueCountries.size,
        categories: Array.isArray(cSnap.docs) ? cSnap.docs.length : 0,
        questions: continental.length,
        activeCountries: uniqueCountries.size,
        inactiveCountries: 0,
        publishedQuestions: continental.length,
        draftQuestions: 0,
      });

      setChartData(CONTINENTS.map(c => ({ name: c.name, value: byContinent[c.id] || 0, emoji: c.emoji })));

      const sorted = Object.entries(byCountry)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([id, count]) => ({ name: getCountryName(id), questions: count, flag: getFlagEmoji(id) }));
      setTopCountries(sorted);
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const pieColors = ['#4CAF50', '#E53935', '#1E88E5', '#8E24AA', '#FF8F00', '#00ACC1', '#B0BEC5'];

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', color: '#64748b' }}>Chargement...</div>;

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 28 }}>🌍</span> Continental Dashboard
        </h2>
        <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Vue d'ensemble du Mode Continental</p>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <KpiCard title="Continents" value={stats.continents} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/></svg>} color="#1E88E5" delay={0} />
        <KpiCard title="Pays" value={stats.countries} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z"/></svg>} color="#4CAF50" delay={0.05} />
        <KpiCard title="Catégories" value={stats.categories} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l-5.5 9h11L12 2z"/></svg>} color="#FF8F00" delay={0.1} />
        <KpiCard title="Questions" value={stats.questions} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>} color="#4169e1" delay={0.15} />
        <KpiCard title="Pays actifs" value={stats.activeCountries} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>} color="#10b981" delay={0.2} />
        <KpiCard title="Publiées" value={stats.publishedQuestions} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>} color="#ffd700" delay={0.25} />
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Questions par continent */}
        <div style={{ ...glass.card, ...glass.slideIn(0.3) }}>
          <div style={glass.glow('#4169e1')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Questions par continent</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {chartData.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top pays */}
        <div style={{ ...glass.card, ...glass.slideIn(0.4) }}>
          <div style={glass.glow('#ffd700')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Top pays les plus joués</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topCountries} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#475569" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#475569" fontSize={11} width={100} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Bar dataKey="questions" fill="#ffd700" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Continent cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16, marginTop: 16 }}>
        {CONTINENTS.map((c, i) => (
          <div key={c.id} style={{ ...glass.card, ...glass.slideIn(0.5 + i * 0.05), cursor: 'default' }}>
            <div style={glass.glow(c.color)} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <span style={{ fontSize: 28 }}>{c.emoji}</span>
              <div>
                <div style={{ color: '#f1f5f9', fontSize: 16, fontWeight: 700 }}>{c.name}</div>
                <div style={{ color: '#64748b', fontSize: 12 }}>{c.countries.length} pays</div>
              </div>
            </div>
            <div style={{ color: '#94a3b8', fontSize: 12, lineHeight: 1.5 }}>{c.description}</div>
            <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
              <span className="tag tag-blue">{chartData.find(d => d.name === c.name)?.value || 0} questions</span>
              <span className="tag tag-green">{c.countries.length} pays</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
