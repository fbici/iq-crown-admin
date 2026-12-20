import { ChartColumn } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CONTINENTS, getFlagEmoji, getCountryName } from '../../config/continentalData';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { glass } from '../../styles/glass';

export const ContinentalStatsPage: React.FC = () => {
  const [continentData, setContinentData] = useState<any[]>([]);
  const [topCountries, setTopCountries] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [difficultyData, setDifficultyData] = useState<any[]>([]);
  const [summary, setSummary] = useState({ totalQuestions: 0, totalPlayers: 0, avgDifficulty: 0, avgTime: 0, avgAccuracy: 0, xp: 0, coins: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    try {
      const qSnap = await getDocs(collection(db, 'questions')).catch(() => ({ docs: [] }));
      const questions = qSnap.docs.map(d => d.data());
      const continental = questions.filter(q => q.continentId || q.countryId);

      // By continent
      const byContinent: Record<string, number> = {};
      CONTINENTS.forEach(c => { byContinent[c.id] = 0; });
      continental.forEach(q => { if (q.continentId && byContinent[q.continentId] !== undefined) byContinent[q.continentId]++; });
      setContinentData(CONTINENTS.map(c => ({ name: c.name, value: byContinent[c.id] || 0, emoji: c.emoji })));

      // Top countries
      const byCountry: Record<string, number> = {};
      continental.forEach(q => { if (q.countryId) byCountry[q.countryId] = (byCountry[q.countryId] || 0) + 1; });
      const sorted = Object.entries(byCountry).sort(([, a], [, b]) => b - a).slice(0, 15);
      setTopCountries(sorted.map(([id, count]) => ({ name: getCountryName(id), questions: count, flag: getFlagEmoji(id) })));

      // By category
      const byCat: Record<string, number> = {};
      continental.forEach(q => { const cat = q.category?.split('_').slice(1).join('_') || q.category; if (cat) byCat[cat] = (byCat[cat] || 0) + 1; });
      setCategoryData(Object.entries(byCat).sort(([, a], [, b]) => b - a).slice(0, 10).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value })));

      // By difficulty
      const byDiff: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
      continental.forEach(q => { if (q.difficulty) byDiff[q.difficulty] = (byDiff[q.difficulty] || 0) + 1; });
      setDifficultyData([
        { name: 'Facile', value: byDiff[1], color: '#10b981' },
        { name: 'Moyen', value: byDiff[2], color: '#ffd700' },
        { name: 'Difficile', value: byDiff[3], color: '#ef4444' },
      ]);

      // Summary
      const diffs = continental.map(q => q.difficulty || 1);
      setSummary({
        totalQuestions: continental.length,
        totalPlayers: 0,
        avgDifficulty: diffs.length > 0 ? diffs.reduce((a: number, b: number) => a + b, 0) / diffs.length : 0,
        avgTime: 0, avgAccuracy: 0, xp: 0, coins: 0,
      });
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const pieColors = ['#4CAF50', '#E53935', '#1E88E5', '#8E24AA', '#FF8F00', '#00ACC1', '#B0BEC5'];

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</div>;

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ marginBottom: 28 }}>
        <h2 className="page-title studio-subpage-title"><ChartColumn className="template-section-icon" size={24} aria-hidden="true" /> Statistiques Continental
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Analyse du mode Continental</p>
      </div>

      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 180px), 1fr))', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Questions', value: summary.totalQuestions, color: '#4169e1' },
          { label: 'Difficulté moy.', value: summary.avgDifficulty.toFixed(1), color: '#ffd700' },
          { label: 'Temps moyen', value: `${summary.avgTime}s`, color: '#06b6d4' },
          { label: 'Réussite moy.', value: `${summary.avgAccuracy}%`, color: '#10b981' },
          { label: 'XP distribués', value: summary.xp.toLocaleString(), color: '#ec4899' },
          { label: 'Coins distribués', value: summary.coins.toLocaleString(), color: '#f97316' },
        ].map((kpi, i) => (
          <div key={i} className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(i * 0.05) }}>
            <div className="studio-subpage-glow" style={glass.glow(kpi.color)} />
            <div style={{ fontSize: 28, fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 4 }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Questions par continent */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.3) }}>
          <div className="studio-subpage-glow" style={glass.glow('#4169e1')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Questions par continent</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={continentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {continentData.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top pays */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.4) }}>
          <div className="studio-subpage-glow" style={glass.glow('#ffd700')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Top pays joués</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topCountries} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#475569" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#475569" fontSize={11} width={100} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
              <Bar dataKey="questions" fill="#ffd700" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top catégories */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.5) }}>
          <div className="studio-subpage-glow" style={glass.glow('#10b981')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Top catégories</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
              <Bar dataKey="value" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Répartition difficulté */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.6) }}>
          <div className="studio-subpage-glow" style={glass.glow('#ef4444')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Répartition difficulté</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={difficultyData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" paddingAngle={4}>
                {difficultyData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
              <Legend formatter={(v) => <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
