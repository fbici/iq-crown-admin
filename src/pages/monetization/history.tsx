import { History } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { IAdRewardLog } from '../../interfaces';
import { glass, anim } from './styles';

export const HistoryPage: React.FC = () => {
  const [logs, setLogs] = useState<IAdRewardLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [page, setPage] = useState(0);
  const pageSize = 25;

  useEffect(() => { loadLogs(); }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'ad_reward_logs'), orderBy('timestamp', 'desc'), limit(500));
      const snap = await getDocs(q);
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as IAdRewardLog)));
    } catch (e) { /* logs unavailable */ }
    setLoading(false);
  };

  const filtered = filter === 'all' ? logs : logs.filter(l => l.adType === filter);
  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const adTypeTag = (type: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      rewarded: { label: 'Rewarded', cls: 'tag-green' },
      interstitial: { label: 'Interstitial', cls: 'tag-blue' },
      banner: { label: 'Banner', cls: 'tag-cyan' },
    };
    const t = map[type] || { label: type, cls: 'tag-violet' };
    return <span className={`tag ${t.cls}`}>{t.label}</span>;
  };

  const rewardTypeTag = (type: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      coins: { label: 'Coins', cls: 'tag-gold' },
      xp: { label: 'XP', cls: 'tag-violet' },
      time: { label: 'Temps', cls: 'tag-cyan' },
      joker: { label: 'Joker', cls: 'tag-pink' },
      chest: { label: 'Coffre', cls: 'tag-orange' },
      reroll: { label: 'Relance', cls: 'tag-blue' },
    };
    const t = map[type] || { label: type, cls: 'tag-violet' };
    return <span className={`tag ${t.cls}`}>{t.label}</span>;
  };

  const formatTime = (ts: any) => {
    if (!ts) return '—';
    const d = ts?.toDate?.() || new Date(ts);
    return d.toLocaleDateString('fr', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={anim.fadeIn}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 className="page-title studio-subpage-title"><History className="template-section-icon" size={24} aria-hidden="true" /> Historique
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Toutes les récompenses distribuées</p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[
          { id: 'all', label: 'Toutes' },
          { id: 'rewarded', label: 'Rewarded' },
          { id: 'interstitial', label: 'Interstitial' },
          { id: 'banner', label: 'Banner' },
        ].map(f => (
          <button
            key={f.id}
            style={glass.tab(filter === f.id)}
            onClick={() => { setFilter(f.id); setPage(0); }}
          >
            {f.label}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: 12, display: 'flex', alignItems: 'center' }}>
          {filtered.length} entrées
        </div>
      </div>

      {/* Table */}
      <div className="studio-subpage-panel" style={{ ...glass.card, padding: 0, overflow: 'hidden', ...anim.slideIn(0.1) }}>
        <table className="data-table studio-secondary-table">
          <thead>
            <tr>
              <th>UID</th>
              <th>Pseudo</th>
              <th>Date</th>
              <th>Type pub</th>
              <th>Type récompense</th>
              <th>Montant</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucune entrée</td></tr>
            ) : paged.map(log => (
              <tr key={log.id}>
                <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>{log.uid?.substring(0, 12)}...</td>
                <td className="row-primary">{log.username || '—'}</td>
                <td style={{ fontSize: 12 }}>{formatTime(log.timestamp)}</td>
                <td>{adTypeTag(log.adType)}</td>
                <td>{rewardTypeTag(log.rewardType)}</td>
                <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{log.rewardAmount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16, gap: 6, alignItems: 'center' }}>
          <button className="btn btn-secondary" disabled={page === 0} onClick={() => setPage(p => p - 1)} style={{ padding: '6px 10px' }}>
            ←
          </button>
          <span style={{ color: 'var(--text-muted)', fontSize: 12, padding: '0 12px' }}>{page + 1} / {totalPages}</span>
          <button className="btn btn-secondary" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} style={{ padding: '6px 10px' }}>
            →
          </button>
        </div>
      )}
    </div>
  );
};
