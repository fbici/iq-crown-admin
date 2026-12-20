import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../../config/firebase';
import { glass } from '../../styles/glass';

interface Participant { id: string; tournamentId: string; uid: string; username: string; score: number; gamesPlayed: number; correctAnswers: number; totalQuestions: number; rank: number; status: string; joinedAt: string; }

export const ParticipantsPage: React.FC = () => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(25);

  useEffect(() => { loadParticipants(); }, []);

  const loadParticipants = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'tournament_participants'));
      const mapped = snap.docs.map(d => {
        const data = d.data();
        // Le jeu écrit `userId` — l'interface historique attend `uid`.
        // Le jeu n'écrit pas `status`: sans défaut, chaque joueur
        // s'affichait « Banni » et ne pouvait pas être exclu.
        return {
          id: d.id, ...data,
          uid: (data as any).uid || (data as any).userId,
          status: (data as any).status || 'active',
        } as Participant;
      });
      // Rang = position dans le classement trié par score.
      mapped.sort((a, b) => (b.score || 0) - (a.score || 0));
      mapped.forEach((p, i) => { p.rank = i + 1; });
      setParticipants(mapped);
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const filtered = participants.filter(p => {
    if (search && !p.username?.toLowerCase().includes(search.toLowerCase()) && !p.uid?.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    return true;
  });

  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const logActivity = async (action: 'exclude' | 'ban', p: Participant) => {
    try {
      const admin = getAuth().currentUser;
      await addDoc(collection(db, 'tournament_activity'), {
        tournamentId: p.tournamentId,
        action,
        admin: admin?.email || 'admin',
        uid: p.uid || '',
        username: p.username || '',
        details: action === 'exclude'
          ? `a exclu ${p.username || '—'} du tournoi`
          : `a banni ${p.username || '—'} du tournoi`,
        timestamp: serverTimestamp(),
      });
    } catch (e) { logger.error(e); }
  };

  const handleExclude = async (p: Participant) => {
    if (!confirm(`Exclure ${p.username} de ce tournoi ?`)) return;
    await updateDoc(doc(db, 'tournament_participants', p.id), { status: 'excluded' });
    await logActivity('exclude', p);
    loadParticipants();
  };

  const handleBan = async (p: Participant) => {
    if (!confirm(`Bannir ${p.username} de ce tournoi ?`)) return;
    await updateDoc(doc(db, 'tournament_participants', p.id), { status: 'banned' });
    await logActivity('ban', p);
    loadParticipants();
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 28 }}>👥</span> Participants
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{filtered.length} participants</p>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <input className="form-input" placeholder="Rechercher..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} style={{ width: 250 }} />
        <select className="form-select" style={{ width: 160 }} value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(0); }}>
          <option value="all">Tous</option><option value="active">Actifs</option>
          <option value="excluded">Exclus</option><option value="banned">Bannis</option>
        </select>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', ...glass.slideIn(0.1) }}>
        <table className="data-table studio-secondary-table">
          <thead>
            <tr><th>Rang</th><th>Joueur</th><th>Score</th><th>Parties</th><th>Précision</th><th>Statut</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucun participant</td></tr>
            ) : paged.map(p => (
              <tr key={p.id}>
                <td style={{ fontWeight: 700, color: p.rank <= 3 ? '#ffd700' : 'var(--text-secondary)' }}>#{p.rank || '—'}</td>
                <td className="row-primary">
                  <div><div style={{ fontWeight: 600 }}>{p.username || '—'}</div><div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{p.uid?.substring(0, 12)}...</div></div>
                </td>
                <td style={{ fontWeight: 600 }}>{p.score || 0}</td>
                <td>{p.gamesPlayed || 0}</td>
                <td>{p.totalQuestions ? Math.round((p.correctAnswers / p.totalQuestions) * 100) : 0}%</td>
                <td>
                  <span className={`tag ${p.status === 'active' ? 'tag-green' : p.status === 'excluded' ? 'tag-orange' : 'tag-red'}`}>
                    {p.status === 'active' ? 'Actif' : p.status === 'excluded' ? 'Exclu' : 'Banni'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {p.status === 'active' && <>
                      <button className="btn btn-ghost" style={{ padding: '4px', fontSize: 11, color: '#ffd700' }} onClick={() => handleExclude(p)}>Exclure</button>
                      <button className="btn btn-ghost" style={{ padding: '4px', fontSize: 11, color: '#ef4444' }} onClick={() => handleBan(p)}>Bannir</button>
                    </>}
                  </div>
                </td>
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
