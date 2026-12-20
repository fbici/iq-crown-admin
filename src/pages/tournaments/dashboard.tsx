import { CalendarDays, CheckCircle2, CircleDollarSign, Coins, Gamepad2, Plus, RefreshCw, Search, Sparkles, Star, Trophy, Users } from 'lucide-react';
import { parseFirestoreDate } from '../../utils/firestoreDates';
import { Link } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, Legend } from 'recharts';
import { glass } from '../../styles/glass';

const KpiCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
  <div className="panel template-tournament-kpi">
    <div><span>{title}</span><strong>{typeof value === 'number' ? value.toLocaleString('fr') : value}</strong></div>
    <span className="template-money-icon" style={{ color, background: `${color}26` }}>{icon}</span>
  </div>
);

export const TournamentDashboard: React.FC = () => {
  const [stats, setStats] = useState({ seasons: 0, activeTournaments: 0, endedTournaments: 0, participants: 0, gamesPlayed: 0, xpDistributed: 0, coinsDistributed: 0, adRevenue: 0 });
  const [chartData, setChartData] = useState<any[]>([]);
  const [topTournaments, setTopTournaments] = useState<any[]>([]);
  const [recent, setRecent] = useState<{ id: string; name: string; status: string; participants: number; start: Date | null }[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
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

  const visibleRecent = recent.filter(item => item.name.toLocaleLowerCase('fr').includes(search.trim().toLocaleLowerCase('fr')) && (statusFilter === 'all' || item.status === statusFilter));
  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="page-header">
        <div><h2 className="page-title"><Trophy size={29} className="template-section-icon" /> Tableau de bord des tournois</h2><p className="page-subtitle">Vue d’ensemble du système de tournois</p></div>
        <div className="page-actions"><Link className="btn btn-primary" to="/tournaments/create"><Plus size={16} /> Créer un tournoi</Link><button className="btn btn-secondary" onClick={loadData}><RefreshCw size={16} /> Rafraîchir</button></div>
      </div>
      <div className="template-money-kpis">
        {[
          { title: 'Saisons', value: stats.seasons, Icon: CalendarDays, color: '#929aff' },
          { title: 'Tournois actifs', value: stats.activeTournaments, Icon: Star, color: '#48d7a3' },
          { title: 'Terminés', value: stats.endedTournaments, Icon: CheckCircle2, color: '#efb859' },
          { title: 'Participants', value: stats.participants, Icon: Users, color: '#929aff' },
          { title: 'Parties', value: stats.gamesPlayed, Icon: Gamepad2, color: '#62cbe6' },
          { title: 'XP distribués', value: stats.xpDistributed, Icon: Sparkles, color: '#f67c94' },
          { title: 'Coins distribués', value: stats.coinsDistributed, Icon: Coins, color: '#efb859' },
          { title: 'Revenus pubs', value: stats.adRevenue.toLocaleString('fr', { style: 'currency', currency: 'USD' }), Icon: CircleDollarSign, color: '#48d7a3' },
        ].map(({ title, value, Icon, color }) => <KpiCard key={title} title={title} value={value} color={color} icon={<Icon size={20} />} />)}
      </div>

      {/* Charts */}
      <div className="template-tournament-grid">
        <div className="panel template-tournament-donut">
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Tournois par statut</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie isAnimationActive={false} data={chartData.filter(entry => entry.value > 0)} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" paddingAngle={4}>
                {chartData.filter(entry => entry.value > 0).map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <text x="50%" y="45%" textAnchor="middle" fill="var(--text-primary)" fontSize="24" fontWeight="700">{chartData.reduce((count, entry) => count + entry.value, 0)}</text>
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="panel template-tournament-top">
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Top tournois par participation</h3>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={topTournaments} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#475569" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#475569" fontSize={11} width={120} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Bar isAnimationActive={false} dataKey="participants" fill="#efae3f" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      <section className="panel studio-table studio-recent-tournaments" tabIndex={0} aria-label="Tournois récents">
        <div className="studio-panel-heading"><h3>Tournois récents</h3><div className="page-actions"><label className="template-search-field"><Search size={15} /><input className="form-input" aria-label="Rechercher un tournoi récent" placeholder="Rechercher…" value={search} onChange={e => setSearch(e.target.value)} /></label><select className="form-select" aria-label="Statut des tournois" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">Tous les statuts</option><option value="active">Actif</option><option value="draft">Brouillon</option><option value="published">Publié</option><option value="ended">Terminé</option><option value="cancelled">Annulé</option></select><Link className="btn btn-secondary btn-sm" to="/tournaments/list">Tout voir</Link></div></div>
        <table className="data-table">
          <thead><tr><th>Nom</th><th>Statut</th><th>Participants</th><th>Début</th></tr></thead>
          <tbody>{visibleRecent.length ? visibleRecent.map(item => <tr key={item.id}>
            <td className="row-primary">{item.name}</td><td><span className={`tag tag-${item.status === 'active' ? 'green' : item.status === 'cancelled' ? 'red' : 'blue'}`}>{({ active: 'Actif', ended: 'Terminé', published: 'Publié', draft: 'Brouillon', cancelled: 'Annulé' } as Record<string, string>)[item.status] ?? item.status}</span></td>
            <td>{item.participants}</td><td>{item.start?.toLocaleDateString('fr') ?? '—'}</td>
          </tr>) : <tr><td colSpan={4} className="studio-data-state">Aucun tournoi correspondant</td></tr>}</tbody>
        </table>
      </section>
      </div>
    </div>
  );
};
