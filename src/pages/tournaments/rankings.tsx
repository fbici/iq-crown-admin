import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { glass } from '../../styles/glass';

interface Ranking { uid: string; username: string; score: number; rank: number; gamesPlayed: number; accuracy: number; country: string; league: string; level: number; }

export const RankingsPage: React.FC = () => {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(25);

  useEffect(() => { loadRankings(); }, []);

  const loadRankings = async () => {
    setLoading(true);
    try {
      // Source de vérité des classements de tournoi: tournament_participants
      // (écrits cumulativement par le jeu). tournament_rankings n'est
      // jamais alimenté par personne.
      const q = query(collection(db, 'tournament_participants'), orderBy('score', 'desc'), limit(500));
      const snap = await getDocs(q);
      setRankings(snap.docs.map(d => {
        const data = d.data();
        return {
          uid: (data.userId as string) || d.id,
          username: (data.username as string) || '—',
          score: (data.score as number) || 0,
          gamesPlayed: (data.gamesPlayed as number) || 0,
          accuracy: Math.round((data.accuracy as number) || 0),
          league: (data.league as string) || '',
          level: 0,
          country: '',
          rank: 0,
        } as Ranking;
      }).map((r, i) => ({ ...r, rank: i + 1 })));
    } catch (e) {
      // Repli: classement global par XP (leaderboards/global/users)
      try {
        const q = query(collection(db, 'leaderboards/global/users'), orderBy('totalXp', 'desc'), limit(500));
        const snap = await getDocs(q);
        setRankings(snap.docs.map((d, i) => {
          const data = d.data();
          return {
            uid: (data.uid as string) || d.id,
            username: (data.username as string) || '—',
            score: (data.totalXp as number) || 0,
            gamesPlayed: (data.gamesPlayed as number) || 0,
            accuracy: Math.round((data.averageAccuracy as number) || 0),
            league: (data.league as string) || '',
            level: (data.level as number) || 0,
            country: '',
            rank: i + 1,
          } as Ranking;
        }));
      } catch (e2) { logger.error(e2); }
    }
    setLoading(false);
  };

  const filtered = rankings.filter(r => {
    if (search && !r.username?.toLowerCase().includes(search.toLowerCase()) && !r.uid?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const leagueColor = (l: string) => {
    const map: Record<string, string> = { bronze: '#cd7f32', silver: 'var(--text-secondary)', gold: '#ffd700', platinum: '#06b6d4', diamond: '#4169e1', legend: '#ef4444' };
    return map[l] || 'var(--text-muted)';
  };

  const exportCSV = () => {
    const headers = ['Rang', 'UID', 'Pseudo', 'Score', 'Parties', 'Précision', 'Pays', 'Ligue', 'Niveau'];
    const rows = filtered.map(r => [r.rank, r.uid, r.username, r.score, r.gamesPlayed, `${r.accuracy || 0}%`, r.country || '', r.league || '', r.level || 0]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `classements_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 28 }}>🥇</span> Classements
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Top {Math.min(filtered.length, 100)} joueurs</p>
        </div>
        <button className="btn btn-secondary" onClick={exportCSV}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
          Export CSV
        </button>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <input className="form-input" placeholder="Rechercher..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} style={{ width: 250 }} />
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', ...glass.slideIn(0.1) }}>
        <table className="data-table studio-secondary-table">
          <thead>
            <tr><th style={{ width: 60 }}>#</th><th>Joueur</th><th>Score</th><th>Parties</th><th>Précision</th><th>Ligue</th><th>Niveau</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucun classement</td></tr>
            ) : paged.map((r, i) => (
              <tr key={`${r.uid}_${i}`}>
                <td>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: 14,
                    background: r.rank <= 3 ? (r.rank === 1 ? '#ffd70018' : r.rank === 2 ? '#94a3b818' : '#cd7f3218') : 'transparent',
                    color: r.rank === 1 ? '#ffd700' : r.rank === 2 ? 'var(--text-secondary)' : r.rank === 3 ? '#cd7f32' : 'var(--text-muted)',
                  }}>
                    {r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}
                  </div>
                </td>
                <td className="row-primary">
                  <div><div style={{ fontWeight: 600 }}>{r.username || '—'}</div><div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{r.uid?.substring(0, 12)}...</div></div>
                </td>
                <td style={{ fontWeight: 700, color: '#ffd700' }}>{(r.score || 0).toLocaleString()}</td>
                <td>{r.gamesPlayed || 0}</td>
                <td>{r.accuracy || 0}%</td>
                <td><span className="tag" style={{ background: `${leagueColor(r.league)}18`, color: leagueColor(r.league), textTransform: 'capitalize' }}>{r.league || '—'}</span></td>
                <td>{r.level || '—'}</td>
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
