import { ChartColumn } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { glass } from '../../styles/glass';

export const TournamentStatsPage: React.FC = () => {
  const [stats, setStats] = useState({ totalPlayers: 0, avgTime: 0, avgAccuracy: 0, questionsPlayed: 0, countries: 0, continents: 0, leagues: 0, adRevenue: 0 });
  const [byCountry, setByCountry] = useState<any[]>([]);
  const [byLeague, setByLeague] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    try {
      const [participantsSnap, questionsSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, 'tournament_participants')).catch(() => ({ docs: [] })),
        getDocs(collection(db, 'questions')).catch(() => ({ docs: [] })),
        getDocs(collection(db, 'leaderboards/global/users')).catch(() => ({ docs: [] })),
      ]);

      const participants = participantsSnap.docs.map(d => d.data());
      const totalPlayers = participants.length;
      const avgAcc = participants.length > 0 ? participants.reduce((s, p) => s + (p.accuracy || 0), 0) / participants.length : 0;

      // By country from users
      const users = usersSnap.docs.map(d => d.data());
      const countryCounts: Record<string, number> = {};
      const leagueCounts: Record<string, number> = {};
      users.forEach(u => {
        if (u.country) countryCounts[u.country] = (countryCounts[u.country] || 0) + 1;
        if (u.league) leagueCounts[u.league] = (leagueCounts[u.league] || 0) + 1;
      });

      setByCountry(Object.entries(countryCounts).sort(([, a], [, b]) => b - a).slice(0, 10).map(([name, value]) => ({ name, value })));
      setByLeague(Object.entries(leagueCounts).map(([name, value]) => ({ name, value })));
      setStats({
        totalPlayers, avgTime: 0, avgAccuracy: Math.round(avgAcc),
        questionsPlayed: questionsSnap.docs.length, countries: Object.keys(countryCounts).length,
        continents: new Set(Object.keys(countryCounts)).size, leagues: Object.keys(leagueCounts).length,
        adRevenue: 0,
      });
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const leagueColors: Record<string, string> = { bronze: '#cd7f32', silver: 'var(--text-secondary)', gold: '#ffd700', platinum: '#06b6d4', diamond: '#4169e1', legend: '#ef4444' };

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</div>;

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ marginBottom: 28 }}>
        <h2 className="page-title studio-subpage-title"><ChartColumn className="template-section-icon" size={24} aria-hidden="true" /> Statistiques Tournois
        </h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 180px), 1fr))', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Joueurs', value: stats.totalPlayers, color: '#4169e1' },
          { label: 'Précision moy.', value: `${stats.avgAccuracy}%`, color: '#10b981' },
          { label: 'Questions', value: stats.questionsPlayed, color: '#3b82f6' },
          { label: 'Pays', value: stats.countries, color: '#ffd700' },
          { label: 'Ligues', value: stats.leagues, color: '#06b6d4' },
          { label: 'Revenus pubs', value: `$${stats.adRevenue.toFixed(2)}`, color: '#f97316' },
        ].map((kpi, i) => (
          <div key={i} className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(i * 0.05) }}>
            <div className="studio-subpage-glow" style={glass.glow(kpi.color)} />
            <div style={{ fontSize: 28, fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 4 }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.3) }}>
          <div className="studio-subpage-glow" style={glass.glow('#ffd700')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Top pays</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byCountry}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
              <Bar dataKey="value" fill="#ffd700" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.4) }}>
          <div className="studio-subpage-glow" style={glass.glow('#4169e1')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Répartition ligues</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={byLeague} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" paddingAngle={4}>
                {byLeague.map((entry, i) => <Cell key={i} fill={leagueColors[entry.name] || 'var(--text-muted)'} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
              <Legend formatter={(v) => <span style={{ color: 'var(--text-secondary)', fontSize: 12, textTransform: 'capitalize' }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
