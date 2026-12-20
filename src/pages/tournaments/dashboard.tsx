import { parseFirestoreDate } from '../../utils/firestoreDates';
import { Link } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, Legend } from 'recharts';
import { glass } from '../../styles/glass';

const KpiCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string; delay: number }> = ({ title, value, icon, color, delay }) => (
  <div className="stat-card" style={{ ...glass.card, ...glass.slideIn(delay) }}>
    <div style={glass.glow(color)} />
    <div style={{ padding: 12, borderRadius: 14, background: `${color}15`, color, display: 'inline-flex' }}>{icon}</div>
    <div style={{ fontSize: 32, fontWeight: 800, color, marginTop: 16, letterSpacing: '-1px' }}>{value}</div>
    <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: 6 }}>{title}</div>
  </div>
);

export const TournamentDashboard: React.FC = () => {
  const [stats, setStats] = useState({ seasons: 0, activeTournaments: 0, endedTournaments: 0, participants: 0, gamesPlayed: 0, xpDistributed: 0, coinsDistributed: 0, adRevenue: 0 });
  const [chartData, setChartData] = useState<any[]>([]);
  const [topTournaments, setTopTournaments] = useState<any[]>([]);
  const [recent, setRecent] = useState<{ id: string; name: string; status: string; participants: number; start: Date | null }[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [seasonsSnap, tournamentsSnap, participantsSnap] = await Promise.all([
        getDocs(collection(db, 'seasons')),
        getDocs(collection(db, 'tournaments')),
        getDocs(collection(db, 'tournament_participants')),
      ]);

      const tournaments = tournamentsSnap.docs.map(d => d.data());
      setRecent(tournamentsSnap.docs.map(d => {
        const entry = d.data();
        return { id: d.id, name: entry.name ?? 'Tournoi', status: entry.status ?? 'draft', participants: entry.currentParticipants ?? 0,
          start: parseFirestoreDate(entry.startDate), created: parseFirestoreDate(entry.createdAt) };
      }).sort((a, b) => (b.created?.getTime() ?? b.start?.getTime() ?? 0) - (a.created?.getTime() ?? a.start?.getTime() ?? 0)).slice(0, 6));
      const active = tournaments.filter(t => t.status === 'active').length;
      const ended = tournaments.filter(t => t.status === 'ended').length;
      const totalXp = tournaments.reduce((s, t) => s + (t.xpDistributed || 0), 0);
      const totalCoins = tournaments.reduce((s, t) => s + (t.coinsDistributed || 0), 0);
      const totalRevenue = tournaments.reduce((s, t) => s + (t.adRevenue || 0), 0);
      const totalGames = tournaments.reduce((s, t) => s + (t.gamesPlayed || 0), 0);

      setStats({
        seasons: seasonsSnap.docs.length,
        activeTournaments: active,
        endedTournaments: ended,
        participants: participantsSnap.docs.length,
        gamesPlayed: totalGames,
        xpDistributed: totalXp,
        coinsDistributed: totalCoins,
        adRevenue: totalRevenue,
      });

      // Chart: tournaments by status
      const byStatus: Record<string, number> = { draft: 0, published: 0, active: 0, ended: 0, cancelled: 0 };
      tournaments.forEach(t => { byStatus[t.status] = (byStatus[t.status] || 0) + 1; });
      setChartData([
        { name: 'Brouillon', value: byStatus.draft, color: '#64748b' },
        { name: 'Publié', value: byStatus.published, color: '#3b82f6' },
        { name: 'Actif', value: byStatus.active, color: '#10b981' },
        { name: 'Terminé', value: byStatus.ended, color: '#ffd700' },
        { name: 'Annulé', value: byStatus.cancelled, color: '#ef4444' },
      ]);

      // Top tournaments by participants
      const sorted = tournaments
        .sort((a, b) => (b.currentParticipants || 0) - (a.currentParticipants || 0))
        .slice(0, 8)
        .map(t => ({ name: t.name?.substring(0, 20) || '—', participants: t.currentParticipants || 0, color: t.color || '#4169e1' }));
      setTopTournaments(sorted);
    } catch (e) { logger.error(e); setLoadError(true); }
    setLoading(false);
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Chargement...</div>;

  if (loadError) return <div className="panel studio-data-state" role="alert">Impossible de charger les tournois. <button className="btn btn-secondary btn-sm" onClick={loadData}>Réessayer</button></div>;

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="page-header">
        <div><h2 className="page-title">Tableau de bord des tournois</h2><p className="page-subtitle">Vue d’ensemble du système de tournois</p></div>
        <div className="page-actions"><Link className="btn btn-primary" to="/tournaments/create">+ Créer un tournoi</Link><button className="btn btn-secondary" onClick={loadData}>↻ Rafraîchir</button></div>
      </div>

      {/* KPIs */}
      <div className="stat-grid studio-module-kpis">
        <KpiCard title="Saisons" value={stats.seasons} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg>} color="#4169e1" delay={0} />
        <KpiCard title="Tournois actifs" value={stats.activeTournaments} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>} color="#10b981" delay={0.05} />
        <KpiCard title="Terminés" value={stats.endedTournaments} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>} color="#ffd700" delay={0.1} />
        <KpiCard title="Participants" value={stats.participants} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>} color="#3b82f6" delay={0.15} />
        <KpiCard title="Parties" value={stats.gamesPlayed.toLocaleString()} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>} color="#06b6d4" delay={0.2} />
        <KpiCard title="XP distribués" value={stats.xpDistributed.toLocaleString()} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>} color="#ec4899" delay={0.25} />
        <KpiCard title="Coins distribués" value={stats.coinsDistributed.toLocaleString()} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>} color="#f97316" delay={0.3} />
        <KpiCard title="Revenus pubs" value={`$${stats.adRevenue.toFixed(2)}`} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>} color="#ffd700" delay={0.35} />
      </div>

      {/* Charts */}
      <div className="studio-grid">
        <div style={{ ...glass.card, ...glass.slideIn(0.4) }}>
          <div style={glass.glow('#4169e1')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Tournois par statut</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={chartData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" paddingAngle={4}>
                {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div style={{ ...glass.card, ...glass.slideIn(0.5) }}>
          <div style={glass.glow('#ffd700')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Top tournois</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={topTournaments} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#475569" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#475569" fontSize={11} width={120} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Bar dataKey="participants" fill="#ffd700" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <section className="panel studio-table studio-recent-tournaments" tabIndex={0} aria-label="Tournois récents">
        <div className="studio-panel-heading"><h3>Tournois récents</h3><Link className="btn btn-secondary btn-sm" to="/tournaments/list">Voir les tournois</Link></div>
        <table className="data-table">
          <thead><tr><th>Nom</th><th>Statut</th><th>Participants</th><th>Début</th></tr></thead>
          <tbody>{recent.length ? recent.map(item => <tr key={item.id}>
            <td className="row-primary">{item.name}</td><td><span className={`tag tag-${item.status === 'active' ? 'green' : item.status === 'cancelled' ? 'red' : 'blue'}`}>{({ active: 'Actif', ended: 'Terminé', published: 'Publié', draft: 'Brouillon', cancelled: 'Annulé' } as Record<string, string>)[item.status] ?? item.status}</span></td>
            <td>{item.participants}</td><td>{item.start?.toLocaleDateString('fr') ?? '—'}</td>
          </tr>) : <tr><td colSpan={4} className="studio-data-state">Aucun tournoi</td></tr>}</tbody>
        </table>
      </section>
    </div>
  );
};
