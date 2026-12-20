import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { IAuditLog } from '../../interfaces';
import { glass } from '../../styles/glass';
import { logger } from '../../utils/logger';

export const AuditLogPage: React.FC = () => {
  const [logs, setLogs] = useState<IAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const pageSize = 25;

  useEffect(() => { loadLogs(); }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'), limit(500));
      const snap = await getDocs(q);
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as IAuditLog)));
    } catch (e) { logger.error('[AuditLog] Collection may not exist:', e); }
    setLoading(false);
  };

  const filtered = filter === 'all' ? logs : logs.filter(l => l.action === filter);
  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const actionTag = (action: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      create: { label: 'Création', cls: 'tag-green' },
      update: { label: 'Modification', cls: 'tag-blue' },
      delete: { label: 'Suppression', cls: 'tag-red' },
      enable: { label: 'Activation', cls: 'tag-green' },
      disable: { label: 'Désactivation', cls: 'tag-orange' },
      import: { label: 'Import', cls: 'tag-violet' },
      export: { label: 'Export', cls: 'tag-cyan' },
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 28 }}>📋</span> Journal d'audit
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Historique des actions sur le Mode Continental</p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['all', 'create', 'update', 'delete', 'enable', 'disable', 'import', 'export'].map(f => (
          <button key={f} style={{
            padding: '8px 16px', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none',
            background: filter === f ? 'rgba(65,105,225,0.12)' : 'transparent',
            color: filter === f ? '#4169e1' : 'var(--text-muted)',
            borderBottom: filter === f ? '2px solid #4169e1' : '2px solid transparent',
          }} onClick={() => { setFilter(f); setPage(0); }}>
            {f === 'all' ? 'Toutes' : f === 'create' ? 'Créations' : f === 'update' ? 'Modifications' : f === 'delete' ? 'Suppressions' : f === 'enable' ? 'Activations' : f === 'disable' ? 'Désactivations' : f === 'import' ? 'Imports' : 'Exports'}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: 12, display: 'flex', alignItems: 'center' }}>{filtered.length} entrées</div>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', ...glass.slideIn(0.1) }}>
        <table className="data-table studio-secondary-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Admin</th>
              <th>Action</th>
              <th>Entité</th>
              <th>Détails</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucune entrée</td></tr>
            ) : paged.map(log => (
              <tr key={log.id}>
                <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{formatTime(log.timestamp)}</td>
                <td className="row-primary">{log.admin}</td>
                <td>{actionTag(log.action)}</td>
                <td>
                  <div style={{ fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{log.entity}</span>
                    {log.entityId && <span style={{ color: 'var(--text-muted)' }}> / {log.entityId}</span>}
                  </div>
                </td>
                <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11, color: '#475569' }}>
                  {log.newValue ? JSON.stringify(log.newValue).substring(0, 80) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16, gap: 6, alignItems: 'center' }}>
          <button className="btn btn-secondary" disabled={page === 0} onClick={() => setPage(p => p - 1)} style={{ padding: '6px 10px' }}>←</button>
          <span style={{ color: 'var(--text-muted)', fontSize: 12, padding: '0 12px' }}>{page + 1} / {totalPages}</span>
          <button className="btn btn-secondary" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} style={{ padding: '6px 10px' }}>→</button>
        </div>
      )}
    </div>
  );
};
