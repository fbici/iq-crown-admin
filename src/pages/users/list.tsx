import { Ban, Check, ChevronLeft, ChevronRight, Coins, Eye, Gamepad2, Mail, MapPin, RefreshCw, Search, Shield, Star, Trash2, Wallet, Zap } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, doc, updateDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useCanManageUsers } from '../../context/AdminContext';
import { adminDeletionEnabled, deletePlayerAccount } from '../../services/adminUsers';
import { IUser } from '../../interfaces';
import { logAudit } from '../../utils/audit';

export const UserList: React.FC = () => {
  const canManageUsers = useCanManageUsers();
  const canDeletePlayer = canManageUsers && adminDeletionEnabled;
  const [deletingPlayer, setDeletingPlayer] = useState(false);
  const [users, setUsers] = useState<IUser[]>([]);
  const [page, setPage] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('all');
  const [showDetail, setShowDetail] = useState<IUser | null>(null);
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const snap = await getDocs(collection(db, 'users'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as IUser));
      setUsers(data);
    } catch (e) { logger.error(e); setLoadError(true); }
    setLoading(false);
  };

  const computeLevel = (xp: number) => Math.floor(xp / 200) + 1;
  const computeLeague = (xp: number): string =>
    xp >= 25000 ? 'legend' : xp >= 10000 ? 'diamond' : xp >= 5000 ? 'platinum' :
    xp >= 2000 ? 'gold' : xp >= 500 ? 'silver' : 'bronze';

  const handleQuickAdjust = async (field: 'xp' | 'coins', amount: number) => {
    if (!showDetail) return;
    const currentValue = field === 'xp' ? (showDetail.totalXp || 0) : (showDetail.coins || 0);
    const newValue = Math.max(0, currentValue + amount);
    try {
      if (field === 'xp') {
        const level = computeLevel(newValue);
        const league = computeLeague(newValue);
        // updatedAt: horodaté pour que le merge du jeu (au lancement)
        // détecte que la version serveur est plus récente et ne ré-écrase
        // pas cette édition avec les valeurs locales.
        await updateDoc(doc(db, 'users', showDetail.id!), {
          totalXp: newValue, level, league, updatedAt: serverTimestamp(),
        });
        // Maintenir le classement global en cohérence
        await setDoc(doc(db, 'leaderboards/global/users', showDetail.id!), {
          uid: showDetail.id, username: showDetail.username,
          totalXp: newValue, level, league, updatedAt: serverTimestamp(),
        }, { merge: true });
        setShowDetail({ ...showDetail, totalXp: newValue, level, league });
      } else {
        await updateDoc(doc(db, 'users', showDetail.id!), {
          coins: newValue, updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'leaderboards/global/users', showDetail.id!), {
          uid: showDetail.id, coins: newValue, updatedAt: serverTimestamp(),
        }, { merge: true });
        setShowDetail({ ...showDetail, coins: newValue });
      }
      setActionMsg(`✅ ${field === 'xp' ? 'XP' : 'Coins'} ${amount > 0 ? 'ajoutés' : 'retirés'} : ${amount > 0 ? '+' : ''}${amount}`);
      await logAudit('adjust', 'user', showDetail.id!, {
        details: `${field} ${amount > 0 ? '+' : ''}${amount} (nouvelle valeur: ${newValue})`,
        newValue: { [field]: newValue },
      });
      setTimeout(() => setActionMsg(''), 3000);
    } catch (e) {
      setActionMsg('❌ Erreur');
    }
  };

  const handleStatusAction = async (newStatus: string) => {
    if (!showDetail) return;
    const labels: Record<string, string> = { active: 'Réactivé', suspended: 'Suspendu', banned: 'Banni' };
    if (!confirm(`Êtes-vous sûr de vouloir ${labels[newStatus]?.toLowerCase()} cet utilisateur ?`)) return;
    try {
      await updateDoc(doc(db, 'users', showDetail.id!), {
        status: newStatus, updatedAt: serverTimestamp(),
      });
      setShowDetail({ ...showDetail, status: newStatus });
      setActionMsg(`✅ Utilisateur ${labels[newStatus]?.toLowerCase()}`);
      await logAudit('status', 'user', showDetail.id!, {
        details: `statut → ${newStatus}`,
        oldValue: showDetail.status || 'active',
        newValue: newStatus,
      });
      setTimeout(() => setActionMsg(''), 3000);
    } catch (e) {
      setActionMsg('❌ Erreur');
    }
  };

  const handleSendNotification = async () => {
    if (!showDetail) return;
    const title = prompt('Titre de la notification :');
    if (!title) return;
    const message = prompt('Message :');
    if (!message) return;
    try {
      await setDoc(doc(db, `users/${showDetail.id}/notifications`, `notif_${Date.now()}`), {
        title, message, type: 'info', createdAt: serverTimestamp(), read: false,
      });
      setActionMsg('✅ Notification envoyée');
      await logAudit('notify', 'user', showDetail.id!, {
        details: `notification « ${title} »`,
        newValue: { title, message },
      });
      setTimeout(() => setActionMsg(''), 3000);
    } catch (e) {
      setActionMsg('❌ Erreur envoi');
    }
  };

  const handleDeleteUser = async (target?: IUser) => {
    const u = target || showDetail;
    if (!canDeletePlayer || deletingPlayer || !u?.id) return;
    const name = u.username || u.id;
    if (!confirm(`Supprimer définitivement le joueur « ${name} » ?\n\nCette action supprime sa fiche, son classement ET son compte Firebase Auth (toutes les connexions). Irréversible.`)) return;
    setDeletingPlayer(true);
    try {
      await deletePlayerAccount(u.id);
      setUsers(prev => prev.filter(x => x.id !== u.id));
      setShowDetail(null);
      setActionMsg('✅ Joueur supprimé (fiche + compte Auth)');
      setTimeout(() => setActionMsg(''), 3000);
    } catch (e: any) {
      logger.error(e);
      const detail = e?.message || 'Erreur inconnue';
      const msg = `❌ Suppression échouée : ${detail}`;
      if (showDetail) {
        setActionMsg(msg);
        setTimeout(() => setActionMsg(''), 6000);
      } else {
        alert(msg);
      }
    } finally {
      setDeletingPlayer(false);
    }
  };

  const filtered = users.filter(u => {
    if (search && !u.username?.toLowerCase().includes(search.toLowerCase()) &&
        !u.email?.toLowerCase().includes(search.toLowerCase()) &&
        !u.country?.toLowerCase().includes(search.toLowerCase()) &&
        !u.id?.toLowerCase().includes(search.toLowerCase())) return false;
    if (leagueFilter !== 'all' && u.league !== leagueFilter) return false;
    return true;
  });

  const leagueColor = (l: string) => {
    switch (l) {
      case 'legend': return '#ef4444';
      case 'diamond': return '#06b6d4';
      case 'platinum': return '#94a3b8';
      case 'gold': return '#ffd700';
      case 'silver': return '#94a3b8';
      default: return '#f97316';
    }
  };

  const leagueLabel = (l: string) => {
    switch (l) {
      case 'legend': return 'Légende';
      case 'diamond': return 'Diamant';
      case 'platinum': return 'Platine';
      case 'gold': return 'Or';
      case 'silver': return 'Argent';
      default: return 'Bronze';
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case 'active': return 'green';
      case 'suspended': return 'orange';
      case 'banned': return 'red';
      default: return 'green';
    }
  };

  const pages = Math.max(1, Math.ceil(filtered.length / 25));
  const currentPage = Math.min(page, pages - 1);
  const visiblePlayers = filtered.slice(currentPage * 25, (currentPage + 1) * 25);
  const statusText: Record<string, string> = { active: 'Actif', banned: 'Banni', suspended: 'Suspendu' };
  return (
    <div className="template-players">
      <div className="page-header">
        <div>
          <h2 className="page-title">Joueurs</h2>
          <p className="page-subtitle">Comptes, progression et actions de modération</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={loadUsers}><RefreshCw size={15} /> Actualiser</button>
        </div>
      </div>

      <div className="toolbar">
        <label className="template-search-field"><Search size={16} /><input className="form-input" aria-label="Rechercher un joueur" placeholder="Pseudo, email, pays, UID…" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} /></label>
        <select className="form-select" style={{ width: 150 }} aria-label="Filtrer les joueurs par ligue" value={leagueFilter} onChange={e => { setLeagueFilter(e.target.value); setPage(0); }}>
          <option value="all">Toutes ligues</option>
          <option value="bronze">Bronze</option>
          <option value="silver">Argent</option>
          <option value="gold">Or</option>
          <option value="platinum">Platine</option>
          <option value="diamond">Diamant</option>
          <option value="legend">Légende</option>
        </select>
        <div className="toolbar-spacer" />
        <span className="toolbar-count">{filtered.length} / {users.length} joueurs</span>
      </div>

      <div className="panel studio-table" tabIndex={0} aria-label="Tableau des joueurs">
        <table className="data-table studio-player-table">
          <thead>
            <tr>
              <th>Pseudo</th>
              <th>Email</th>
              <th>Pays</th>
              <th>Niv.</th>
              <th>Ligue</th>
              <th>XP</th>
              <th>Coins</th>
              <th>Parties</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Chargement...</td></tr>
            ) : loadError ? (
              <tr><td colSpan={10}><div className="studio-data-state" role="alert">Impossible de charger les joueurs. <button className="btn btn-secondary btn-sm" onClick={loadUsers}>Réessayer</button></div></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={10}>
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
                  </div>
                  <div className="empty-state-title">Aucun joueur trouvé</div>
                  <div className="empty-state-hint">Aucun compte ne correspond à la recherche ou aux filtres appliqués.</div>
                </div>
              </td></tr>
            ) : visiblePlayers.map(u => (
              <tr key={u.id}>
                <td className="row-primary"><span className="studio-player"><span className="studio-player-avatar" aria-hidden="true">{u.username?.trim().charAt(0).toUpperCase() || '?'}</span>{u.username || 'Joueur'}</span></td>
                <td style={{ color: '#94a3b8' }}>{u.email || '—'}</td>
                <td style={{ color: '#94a3b8' }}>{u.country ? <span className="template-player-meta"><MapPin size={13} /> {u.country}</span> : '—'}</td>
                <td>Niv. {u.level || 1}</td>
                <td>
                  <span className="tag" style={{ background: `${leagueColor(u.league)}18`, color: leagueColor(u.league) }}>
                    <Shield size={13} /> {leagueLabel(u.league)}
                  </span>
                </td>
                <td className="studio-value">{(u.totalXp || 0).toLocaleString('fr')} XP</td>
                <td className="studio-coins"><span className="template-player-meta"><Coins size={13} /> {(u.coins || 0).toLocaleString('fr')}</span></td>
                <td>{u.gamesPlayed || 0}</td>
                <td><span className={`tag tag-${statusColor(u.status || 'active')}`}><span aria-hidden="true" className="template-status-dot" /> {statusText[u.status || 'active'] ?? u.status}</span></td>
                <td>
                  <div className="row-actions" style={{ display: 'flex', gap: 2 }}>
                  <button className="btn template-edit-btn btn-sm" aria-label="Voir le profil" title="Voir le profil" onClick={() => setShowDetail(u)}><Eye size={15} /></button>
                  <button className="btn btn-danger-outline btn-sm" title="Supprimer le joueur (compte compris)" disabled={!canDeletePlayer || deletingPlayer} aria-label="Supprimer définitivement le joueur" onClick={() => handleDeleteUser(u)}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !loadError && <div className="studio-table-footer studio-embedded-footer">
          <span className="toolbar-count">Page {currentPage + 1} sur {pages}</span>
          <div className="page-actions">
            <button className="btn btn-secondary btn-sm" aria-label="Page précédente" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={15} /></button>
            <button className="btn btn-secondary btn-sm" aria-label="Page suivante" disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={15} /></button>
          </div>
        </div>}
      </div>

      {/* User Detail Dialog */}
      {showDetail && (
        <div className="dialog-overlay" onClick={() => setShowDetail(null)}>
          <div className="dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="dialog-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: `linear-gradient(135deg, ${leagueColor(showDetail.league)}, ${leagueColor(showDetail.league)}88)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18, fontWeight: 800, color: '#fff',
                }}>
                  {showDetail.username?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <h3 style={{ color: '#f1f5f9', fontSize: 18, fontWeight: 700, margin: 0 }}>{showDetail.username}</h3>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 2 }}>
                    <span className={`tag tag-${statusColor(showDetail.status || 'active')}`}>{showDetail.status || 'active'}</span>
                    <span className="tag" style={{ background: `${leagueColor(showDetail.league)}18`, color: leagueColor(showDetail.league) }}>
                      {leagueLabel(showDetail.league)}
                    </span>
                    <span style={{ color: '#64748b', fontSize: 11 }}>Niv. {showDetail.level || 1}</span>
                  </div>
                </div>
              </div>
              <button className="btn btn-ghost" onClick={() => setShowDetail(null)}>✕</button>
            </div>
            <div className="dialog-body" style={{ maxHeight: 500, overflowY: 'auto' }}>
              {actionMsg && (
                <div style={{
                  background: actionMsg.startsWith('✅') ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                  border: `1px solid ${actionMsg.startsWith('✅') ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                  borderRadius: 8, padding: '8px 12px', marginBottom: 16,
                  color: actionMsg.startsWith('✅') ? '#10b981' : '#ef4444',
                  fontSize: 13,
                }}>
                  {actionMsg}
                </div>
              )}

              {/* ── Info Grid ── */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
                {[
                  { label: 'XP Total', value: (showDetail.totalXp || 0).toLocaleString(), color: '#ffd700', icon: <Star size={18} /> },
                  { label: 'Coins', value: (showDetail.coins || 0).toLocaleString(), color: '#f97316', icon: <Coins size={18} /> },
                  { label: 'Parties', value: `${showDetail.gamesWon || 0}/${showDetail.gamesPlayed || 0}`, color: '#10b981', icon: <Gamepad2 size={18} /> },
                ].map(item => (
                  <div key={item.label} style={{
                    background: 'var(--bg-input, #1a1a2e)', border: '1px solid var(--border)',
                    borderRadius: 10, padding: '10px 12px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 18, marginBottom: 4 }}>{item.icon}</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: item.color }}>{item.value}</div>
                    <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{item.label}</div>
                  </div>
                ))}
              </div>

              {/* ── Quick Stats ── */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
                {[
                  { label: 'Email', value: showDetail.email || '—' },
                  { label: 'Pays', value: showDetail.country || '—' },
                  { label: 'UID', value: showDetail.id || '—' },
                  { label: 'Win Rate', value: showDetail.gamesPlayed ? `${((showDetail.gamesWon / showDetail.gamesPlayed) * 100).toFixed(1)}%` : '0%' },
                  { label: 'Score max', value: (showDetail.bestScore || 0).toLocaleString() },
                  { label: 'Précision', value: showDetail.averageAccuracy ? `${(showDetail.averageAccuracy * 100).toFixed(0)}%` : '—' },
                  { label: 'Temps moyen', value: showDetail.averageResponseTime ? `${showDetail.averageResponseTime.toFixed(1)}s` : '—' },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12, color: '#64748b' }}>{item.label}</span>
                    <span style={{ fontSize: 12, color: '#f1f5f9', fontWeight: 500 }}>{item.value}</span>
                  </div>
                ))}
              </div>

              {/* ── XP / Coins Adjustment ── */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9', marginBottom: 10 }}>
                  <Wallet size={16} /> Ajustement rapide
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ background: 'var(--bg-input, #1a1a2e)', border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                    <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>XP</div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 14, color: '#ef4444' }}
                        onClick={() => handleQuickAdjust('xp', -500)}>−500</button>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 14, color: '#ffd700' }}
                        onClick={() => handleQuickAdjust('xp', 500)}>+500</button>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 14, color: '#10b981' }}
                        onClick={() => handleQuickAdjust('xp', 2000)}>+2000</button>
                    </div>
                  </div>
                  <div style={{ background: 'var(--bg-input, #1a1a2e)', border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                    <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>Coins</div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 14, color: '#ef4444' }}
                        onClick={() => handleQuickAdjust('coins', -100)}>−100</button>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 14, color: '#ffd700' }}
                        onClick={() => handleQuickAdjust('coins', 500)}>+500</button>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 14, color: '#10b981' }}
                        onClick={() => handleQuickAdjust('coins', 2000)}>+2000</button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Status Actions ── */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9', marginBottom: 10 }}>
                  <Zap size={16} /> Actions
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {(showDetail.status || 'active') !== 'active' && (
                    <button className="btn" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)', fontSize: 12 }}
                      onClick={() => handleStatusAction('active')}>
                      <Check size={15} /> Réactiver
                    </button>
                  )}
                  {(showDetail.status || 'active') !== 'suspended' && (
                    <button className="btn" style={{ background: 'rgba(251,191,36,0.15)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.3)', fontSize: 12 }}
                      onClick={() => handleStatusAction('suspended')}>
                      ⏸️ Suspendre
                    </button>
                  )}
                  {(showDetail.status || 'active') !== 'banned' && (
                    <button className="btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', fontSize: 12 }}
                      onClick={() => handleStatusAction('banned')}>
                      <Ban size={15} /> Bannir
                    </button>
                  )}
                  <button className="btn" style={{ background: 'rgba(65,105,225,0.15)', color: '#8aa6ff', border: '1px solid rgba(65,105,225,0.3)', fontSize: 12 }}
                    onClick={() => handleSendNotification()}>
                    <Mail size={15} /> Envoyer une notification
                  </button>
                  <button className="btn" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.35)', fontSize: 12 }}
                    disabled={!canDeletePlayer || deletingPlayer}
                    onClick={() => handleDeleteUser()}>
                    {deletingPlayer ? 'Suppression en cours…' : adminDeletionEnabled ? <><Trash2 size={15} /> Supprimer le joueur</> : 'Suppression définitive indisponible'}
                  </button>
                </div>
              </div>
            </div>
            <div className="dialog-footer" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowDetail(null)}>Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
