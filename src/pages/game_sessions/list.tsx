import { CalendarDays, ChevronLeft, ChevronRight, Crosshair, Gamepad2, Globe2, LayoutPanelLeft, RefreshCw, Target, Trophy, Zap } from 'lucide-react';
import { parseFirestoreDate } from '../../utils/firestoreDates';
import React, { useState, useEffect } from 'react';
import { db } from '../../config/firebase';
import { collection, getDocs, query, orderBy, limit, Timestamp } from 'firebase/firestore';

interface GameSession {
  id: string;
  userId: string;
  mode: string;
  category: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  timestamp?: Timestamp;
  createdAt?: Timestamp;
}

export const GameSessionsPage: React.FC = () => {
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [modeFilter, setModeFilter] = useState('all');
  const [stats, setStats] = useState({ total: 0, avgScore: 0, avgAccuracy: 0, byMode: {} as Record<string, number> });

  useEffect(() => { loadSessions(); }, []);

  const loadSessions = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const q = query(collection(db, 'game_sessions'), orderBy('createdAt', 'desc'), limit(200));
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as GameSession));
      setSessions(data);
      setPage(0);

      // Compute stats
      const total = data.length;
      const avgScore = total > 0 ? data.reduce((s, x) => s + x.score, 0) / total : 0;
      const avgAccuracy = total > 0 ? data.reduce((s, x) => s + (x.totalQuestions > 0 ? (x.correctAnswers / x.totalQuestions) * 100 : 0), 0) / total : 0;
      const byMode: Record<string, number> = {};
      data.forEach(s => { byMode[s.mode] = (byMode[s.mode] || 0) + 1; });
      setStats({ total, avgScore, avgAccuracy, byMode });
    } catch (e) {
      console.error('Error loading sessions:', e);
      setLoadError(true);
    }
    setLoading(false);
  };

  const modes = {
    all: { label: 'Toutes', icon: null, color: '#959cff' },
    quiz: { label: 'Quiz', icon: Zap, color: '#929aff' },
    millionaire: { label: 'Millionnaire', icon: Trophy, color: '#efb859' },
    daily: { label: 'Défi du jour', icon: CalendarDays, color: '#63cced' },
    continental: { label: 'Continental', icon: Globe2, color: '#55dcb1' },
  };
  const filtered = modeFilter === 'all' ? sessions : sessions.filter(s => s.mode === modeFilter);

  const pageCount = Math.max(1, Math.ceil(filtered.length / 25));
  const visibleSessions = filtered.slice(page * 25, (page + 1) * 25);

  const formatDate = (ts?: Timestamp) => {
    const d = parseFirestoreDate(ts);
    if (!d) return '—';
    return d.toLocaleDateString('fr') + ' ' + d.toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="template-sessions">
      <div className="page-header">
        <div><h1 className="page-title">Sessions de jeu</h1><p className="page-subtitle">Historique des parties jouées</p></div>
        <button className="btn btn-secondary" disabled={loading} onClick={loadSessions}><RefreshCw size={16} /> Actualiser</button>
      </div>

      <div className="template-session-kpis">
        {[
          { label: 'Total sessions', value: stats.total, color: '#8a91ff', icon: Gamepad2 },
          { label: 'Score moyen', value: Math.round(stats.avgScore), color: '#efb859', icon: Target },
          { label: 'Précision moy.', value: `${stats.avgAccuracy.toLocaleString('fr', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`, color: '#48d7a3', icon: Crosshair },
          { label: 'Modes joués', value: Object.keys(stats.byMode).length, color: '#62cbe6', icon: LayoutPanelLeft },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="panel template-session-kpi">
            <span>{label}</span><div><i style={{ color, background: `${color}29` }}><Icon size={25} /></i><strong>{loading || loadError ? '—' : value}</strong></div>
          </div>
        ))}
      </div>
      <div className="studio-chipbar template-session-filters" aria-label="Modes de jeu">
        {Object.entries(modes).map(([key, { label, color, icon: Icon }]) => <button className="btn" key={key} aria-pressed={modeFilter === key} style={{ color, borderColor: color }} onClick={() => { setModeFilter(key); setPage(0); }}>
          {Icon && <Icon size={17} />} {label}
        </button>)}
      </div>

      {/* Table */}
      <div className="panel studio-table" tabIndex={0} aria-label="Historique des sessions">
        <table className="data-table">
          <thead>
            <tr>
              <th>Mode</th>
              <th>Catégorie</th>
              <th>Score</th>
              <th>Correct</th>
              <th>Précision</th>
              <th>Utilisateur</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : loadError ? (
              <tr><td colSpan={7}><div className="studio-data-state" role="alert">Impossible de charger les sessions. <button className="btn btn-secondary btn-sm" onClick={loadSessions}>Réessayer</button></div></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7}><div className="empty-state"><div className="empty-state-icon" aria-hidden="true"><Gamepad2 size={68} strokeWidth={1.35} /></div><div className="empty-state-title">Aucune session</div><p className="empty-state-hint">{modeFilter === 'all' ? 'Les parties jouées apparaîtront ici.' : 'Aucune partie pour ce mode.'}</p><button className="btn btn-secondary" onClick={loadSessions}><RefreshCw size={16} /> Actualiser</button></div></td></tr>
            ) : visibleSessions.map(s => {
              const mode = modes[s.mode as keyof typeof modes];
              const ModeIcon = mode?.icon ?? Gamepad2;
              return (
              <tr key={s.id}>
                <td>
                  <span className="tag" style={{ background: `${mode?.color ?? '#8091ab'}18`, color: mode?.color ?? 'var(--text-secondary)' }}>
                    <ModeIcon size={14} /> {mode?.label ?? s.mode}
                  </span>
                </td>
                <td style={{ color: 'var(--text-secondary)', fontSize: 12, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {s.category || '—'}
                </td>
                <td style={{ color: '#ffd700', fontWeight: 600 }}>{s.score.toLocaleString()}</td>
                <td>{s.correctAnswers}/{s.totalQuestions}</td>
                <td>
                  <span style={{
                    color: s.totalQuestions > 0 && (s.correctAnswers / s.totalQuestions) >= 0.7 ? '#10b981' : '#ef4444',
                    fontWeight: 500,
                  }}>
                    {s.totalQuestions > 0 ? `${((s.correctAnswers / s.totalQuestions) * 100).toFixed(0)}%` : '—'}
                  </span>
                </td>
                <td style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'monospace' }}>
                  {s.userId.substring(0, 12)}...
                </td>
                <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                  {formatDate(s.createdAt || s.timestamp)}
                </td>
              </tr>
            ); })}
          </tbody>
        </table>
        {!loading && !loadError && <div className="studio-table-footer studio-embedded-footer">
          <span className="toolbar-count">{filtered.length} session{filtered.length !== 1 ? 's' : ''}</span>
          <div className="page-actions">
            <button className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft size={15} /> Précédent</button>
            <span className="toolbar-count">{page + 1} / {pageCount}</span>
            <button className="btn btn-secondary btn-sm" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}>Suivant <ChevronRight size={15} /></button>
          </div>
        </div>}
      </div>
    </div>
  );
};
