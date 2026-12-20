import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { ITournamentActivity } from '../../interfaces';
import { glass } from '../../styles/glass';
import { logger } from '../../utils/logger';

export const TournamentActivityPage: React.FC = () => {
  const [logs, setLogs] = useState<ITournamentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const pageSize = 25;

  useEffect(() => { loadLogs(); }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'tournament_activity'), orderBy('timestamp', 'desc'), limit(500));
      const snap = await getDocs(q);
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as ITournamentActivity)));
    } catch (e) { logger.error('[ActivityLog] Collection may not exist:', e); }
    setLoading(false);
  };

  const filtered = filter === 'all' ? logs : logs.filter(l => l.action === filter);
  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const actionTag = (action: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      create: { label: 'Création', cls: 'tag-green' }, update: { label: 'Modification', cls: 'tag-blue' },
      publish: { label: 'Publication', cls: 'tag-violet' }, activate: { label: 'Activation', cls: 'tag-green' },
      end: { label: 'Terminé', cls: 'tag-gold' }, cancel: { label: 'Annulé', cls: 'tag-red' },
      join: { label: 'Inscription', cls: 'tag-cyan' }, leave: { label: 'Retrait', cls: 'tag-orange' },
      reward: { label: 'Récompense', cls: 'tag-gold' }, exclude: { label: 'Exclusion', cls: 'tag-orange' },
      ban: { label: 'Bannissement', cls: 'tag-red' },
    };
    const t = map[action] || { label: action, cls: 'tag-violet' };
    return <span className={`tag ${t.cls}`}>{t.label}</span>;
  };

  const formatTime = (ts: any) => {
    if (!ts) return '—';
    const d = ts?.toDate?.() || new Date(ts);
    return d.toLocaleDateString('fr', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 28 }}>📋</span> Journal d'activité
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Historique des actions sur les tournois</p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {['all', 'create', 'update', 'publish', 'activate', 'end', 'cancel', 'join', 'leave', 'reward', 'exclude', 'ban'].map(f => (
          <button key={f} style={{
            padding: '6px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: 'none',
            background: filter === f ? 'rgba(65,105,225,0.12)' : 'transparent',
            color: filter === f ? '#4169e1' : 'var(--text-muted)',
          }} onClick={() => { setFilter(f); setPage(0); }}>
            {f === 'all' ? 'Toutes' : actionTag(f).props.children}
          </button>
        ))}
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', ...glass.slideIn(0.1) }}>
        <table className="data-table studio-secondary-table">
          <thead>
            <tr><th>Date</th><th>Action</th><th>Tournoi</th><th>Joueur</th><th>Détails</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucune activité</td></tr>
            ) : paged.map(log => (
              <tr key={log.id}>
                <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{formatTime(log.timestamp)}</td>
                <td>{actionTag(log.action)}</td>
                <td className="row-primary" style={{ fontSize: 12 }}>{log.tournamentId?.substring(0, 16)}...</td>
                <td style={{ fontSize: 12 }}>{log.username || log.admin || '—'}</td>
                <td style={{ fontSize: 11, color: '#475569', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.details || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16, gap: 6, alignItems: 'center' }}>
          <button className="btn btn-secondary" disabled={page === 0} onClick={() => setPage(p => p - 1)} style={{ padding: '6px 10px' }}>←</button>
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{page + 1} / {totalPages}</span>
          <button className="btn btn-secondary" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} style={{ padding: '6px 10px' }}>→</button>
        </div>
      )}
    </div>
  );
};
