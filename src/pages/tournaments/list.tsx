import { Play, Square, Trash2 } from 'lucide-react';
import { Trophy } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useNavigate } from 'react-router-dom';
import { glass } from '../../styles/glass';

interface TournamentRow { id: string; name: string; status: string; gameMode: string; startDate: string; endDate: string; currentParticipants: number; maxParticipants: number; questionsCount: number; color: string; }

export const TournamentsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState<TournamentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => { loadTournaments(); }, []);

  const loadTournaments = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'tournaments'));
      setTournaments(snap.docs.map(d => ({ id: d.id, ...d.data() } as TournamentRow)));
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const filtered = tournaments.filter(t => {
    if (search && !t.name?.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    return true;
  });

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce tournoi ?')) return;
    await deleteDoc(doc(db, 'tournaments', id));
    loadTournaments();
  };

  // Changement de statut rapide depuis la liste (le bug « resté en À venir »
  // venait du fait que seul l'écran d'édition pouvait changer le statut).
  const handleSetStatus = async (id: string, status: string, label: string) => {
    if (!confirm(`Passer ce tournoi en « ${label} » ?`)) return;
    try {
      await updateDoc(doc(db, 'tournaments', id), { status, updatedAt: serverTimestamp() });
      setTournaments(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    } catch (e) { logger.error(e); }
  };

  const statusTag = (s: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      draft: { label: 'Brouillon', cls: 'tag-orange' }, published: { label: 'Publié', cls: 'tag-blue' },
      active: { label: 'Actif', cls: 'tag-green' }, ended: { label: 'Terminé', cls: 'tag-gold' }, cancelled: { label: 'Annulé', cls: 'tag-red' },
    };
    const t = map[s] || { label: s, cls: 'tag-violet' };
    return <span className={`tag ${t.cls}`}>{t.label}</span>;
  };

  const modeLabel = (m: string) => {
    const map: Record<string, string> = { quiz: 'Quiz', millionaire: 'Millionnaire', daily: 'Défi du jour', continental: 'Continental', mixed: 'Mixte' };
    return map[m] || m;
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="page-header">
        <div>
          <h2 className="page-title studio-subpage-title"><Trophy className="template-section-icon" size={24} aria-hidden="true" /> Tournois
          </h2>
          <p className="page-subtitle">Créer, activer et suivre les tournois du jeu</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => navigate('/tournaments/create')}>+ Nouveau tournoi</button>
        </div>
      </div>

      {/* Filters */}
      <div className="toolbar">
        <input className="header-search" placeholder="Rechercher un tournoi..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 250 }} />
        <select className="form-select" style={{ width: 160 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="all">Tous les statuts</option>
          <option value="draft">Brouillon</option><option value="published">Publié</option>
          <option value="active">Actif</option><option value="ended">Terminé</option><option value="cancelled">Annulé</option>
        </select>
        <div className="toolbar-spacer" />
        <span className="toolbar-count">{filtered.length} / {tournaments.length} tournois</span>
      </div>

      {/* Table */}
      <div className="panel" style={glass.slideIn(0.1)}>
        <table className="data-table studio-secondary-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Statut</th>
              <th>Mode</th>
              <th>Période</th>
              <th>Participants</th>
              <th>Questions</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7}>
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                  </div>
                  <div className="empty-state-title">Aucun tournoi</div>
                  <div className="empty-state-hint">Créez votre premier tournoi ou modifiez les filtres de recherche.</div>
                </div>
              </td></tr>
            ) : filtered.map(t => (
              <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tournaments/create?id=${t.id}`)}>
                <td className="row-primary">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: t.color || '#4169e1', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{t.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{t.id}</div>
                    </div>
                  </div>
                </td>
                <td>{statusTag(t.status)}</td>
                <td><span className="tag tag-cyan">{modeLabel(t.gameMode)}</span></td>
                <td style={{ fontSize: 12 }}>
                  {t.startDate ? new Date(t.startDate).toLocaleDateString('fr') : '—'}
                  {t.startDate && t.endDate ? ' → ' : ''}
                  {t.endDate ? new Date(t.endDate).toLocaleDateString('fr') : ''}
                </td>
                <td>{t.currentParticipants || 0}/{t.maxParticipants || '∞'}</td>
                <td>{t.questionsCount || 0}</td>
                <td>
                  <div className="row-actions" style={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  {t.status !== 'active' && t.status !== 'cancelled' && t.status !== 'ended' && (
                    <button className="btn btn-ghost btn-sm" style={{ color: '#10b981' }}
                      title="Activer (rendre jouable immédiatement)"
                      onClick={e => { e.stopPropagation(); handleSetStatus(t.id, 'active', 'Actif'); }}>
                      <Play size={14} aria-hidden="true" /> Activer
                    </button>
                  )}
                  {t.status === 'active' && (
                    <button className="btn btn-ghost btn-sm" style={{ color: '#ffd700' }}
                      title="Marquer comme terminé"
                      onClick={e => { e.stopPropagation(); handleSetStatus(t.id, 'ended', 'Terminé'); }}>
                      <Square size={14} aria-hidden="true" /> Terminer
                    </button>
                  )}
                  <button type="button" aria-label="Supprimer" className="btn btn-ghost studio-icon-action studio-icon-action-danger btn-sm" style={{ color: '#ef4444' }} title="Supprimer"
                    onClick={e => { e.stopPropagation(); handleDelete(t.id); }}>
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
