import world from '../../assets/world-outline.json';
import { Download, Earth, Flag, Globe2, ListChecks, Shapes, Star } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CONTINENTS, COUNTRY_FLAGS, getFlagEmoji, getCountryName } from '../../config/continentalData';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { glass } from '../../styles/glass';

const KpiCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string; delay: number }> = ({ title, value, icon, color }) => (
  <div className="panel template-continent-kpi" style={{ '--kpi-accent': color } as React.CSSProperties}>
    <div>{icon}<span>{title}</span></div><strong>{typeof value === 'number' ? value.toLocaleString('fr') : value}</strong>
  </div>
);

function CountryMap({ ids }: { ids: string[] }) {
  const points: Record<string, number[]> = world.points;
  const markers = ids.flatMap(id => {
    const code = Array.from(COUNTRY_FLAGS[id] ?? '').map(letter => String.fromCharCode((letter.codePointAt(0) ?? 0) - 0x1f1e6 + 65)).join('');
    const point = points[code];
    return point ? [{ id, x: point[0], y: point[1] }] : [];
  });
  return <div className="panel template-world-map"><h3>Pays avec des questions</h3>
    <svg viewBox="0 0 400 216" role="img" aria-label={`${markers.length} pays représentés sur la carte`}>
      <g className="template-world-land">{world.shapes.map((path, index) => <path key={index} d={path} />)}</g>
      <g className="template-world-points">{markers.map(({ id, x, y }) => <circle key={id} cx={x} cy={y} r="2.5"><title>{getCountryName(id)}</title></circle>)}</g>
    </svg><small><i /> {markers.length} pays sur la carte · {ids.length} avec des questions</small>
  </div>;
}

export const ContinentalDashboard: React.FC = () => {
  const [stats, setStats] = useState({ continents: 7, countries: 0, categories: 0, questions: 0, activeCountries: 0, inactiveCountries: 0, publishedQuestions: 0, draftQuestions: 0 });
  const [chartData, setChartData] = useState<any[]>([]);
  const [topCountries, setTopCountries] = useState<any[]>([]);
  const [activeIds, setActiveIds] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [qSnap, cSnap] = await Promise.all([
        getDocs(collection(db, 'questions')),
        getDocs(collection(db, 'categories')),
      ]);

      const questions = qSnap.docs.map(d => d.data());
      const continental = questions.filter(q => q.continentId || q.countryId);


      // Count by continent
      const byContinent: Record<string, number> = {};
      const byCountry: Record<string, number> = {};
      CONTINENTS.forEach(c => { byContinent[c.id] = 0; });

      continental.forEach(q => {
        if (q.continentId && byContinent[q.continentId] !== undefined) byContinent[q.continentId]++;
        if (q.countryId) byCountry[q.countryId] = (byCountry[q.countryId] || 0) + 1;
      });

      const uniqueCountries = new Set<string>(continental.flatMap(q => typeof q.countryId === 'string' && q.countryId ? [q.countryId] : []));
      setActiveIds([...uniqueCountries]);

      setStats({
        continents: 7,
        countries: uniqueCountries.size,
        categories: Array.isArray(cSnap.docs) ? cSnap.docs.length : 0,
        questions: continental.length,
        activeCountries: uniqueCountries.size,
        inactiveCountries: 0,
        publishedQuestions: continental.filter(q => q.status === 'published' || q.published === true).length,
        draftQuestions: continental.filter(q => q.status === 'draft').length,
      });

      setChartData(CONTINENTS.map(c => ({ name: c.name, value: byContinent[c.id] || 0, emoji: c.emoji })));

      const sorted = Object.entries(byCountry)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([id, count]) => ({ name: getCountryName(id), questions: count, flag: getFlagEmoji(id) }));
      setTopCountries(sorted);
    } catch (e) { logger.error(e); setFailed(true); }
    setLoading(false);
  };

  const pieColors = ['#4CAF50', '#E53935', '#1E88E5', '#8E24AA', '#FF8F00', '#00ACC1', '#B0BEC5'];

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', color: '#64748b' }}>Chargement...</div>;

  if (failed) return <div className="panel studio-data-state" role="alert">Impossible de charger les données continentales. <button className="btn btn-secondary" onClick={loadData}>Réessayer</button></div>;
  const exportSummary = () => {
    const rows = chartData.map(row => `${row.name};${row.value}`);
    const url = URL.createObjectURL(new Blob([`\uFEFFContinent;Questions\n${rows.join('\n')}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'iq-crown-continental.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="template-continental">
      <div className="page-header"><div><h2 className="page-title"><Globe2 className="template-section-icon" size={28} /> Mode Continental</h2><p className="page-subtitle">Vue d’ensemble du Mode Continental</p></div>
        <button className="btn btn-secondary" onClick={exportSummary}><Download size={16} /> Exporter</button></div>
      <div className="template-continental-kpis">
        <KpiCard title="Continents" value={stats.continents} icon={<Earth size={19} />} color="#56c6eb" delay={0} />
        <KpiCard title="Pays" value={stats.countries} icon={<Flag size={19} />} color="#929aff" delay={0} />
        <KpiCard title="Catégories" value={stats.categories} icon={<Shapes size={19} />} color="#efb859" delay={0} />
        <KpiCard title="Questions" value={stats.questions} icon={<ListChecks size={19} />} color="#929aff" delay={0} />
        <KpiCard title="Pays représentés" value={stats.activeCountries} icon={<Globe2 size={19} />} color="#55dcb1" delay={0} />
        <KpiCard title="Publiées" value={stats.publishedQuestions || (stats.questions > 0 && !stats.draftQuestions ? '—' : 0)} icon={<Star size={19} />} color="#efb859" delay={0} />
      </div>

      {/* Charts */}
      <div className="template-continental-charts">
        <CountryMap ids={activeIds} />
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
              <Bar isAnimationActive={false} dataKey="value" radius={[6, 6, 0, 0]}>
                {chartData.map((_, i) => <Cell key={i} fill={i % 2 ? "#22bfd6" : "#39d4ad"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top pays */}
        <div style={{ ...glass.card, ...glass.slideIn(0.4) }}>
          <div style={glass.glow('#ffd700')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Pays avec le plus de questions</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topCountries} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#475569" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#475569" fontSize={11} width={100} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Bar isAnimationActive={false} dataKey="questions" fill="#efae3f" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Continent cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 16, marginTop: 16 }}>
        {CONTINENTS.map((c, i) => (
          <div key={c.id} style={{ ...glass.card, ...glass.slideIn(0.5 + i * 0.05), cursor: 'default' }}>
            <div style={glass.glow(c.color)} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <Globe2 size={25} style={{ color: c.color }} />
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
