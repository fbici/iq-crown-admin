import { Bell, Clock3, Info, Users, PartyPopper, Plus, RefreshCw, Send, Trash2, TriangleAlert, X } from 'lucide-react';
import { parseFirestoreDate } from '../../utils/firestoreDates';
import React, { useState, useEffect } from 'react';
import { db } from '../../config/firebase';
import { collection, getDocs, addDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';

interface AppNotification {
  id?: string;
  title: string;
  message: string;
  type: string;
  targetUserId?: string;
  createdAt?: any;
}

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', type: 'info', targetUserId: '' });
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      // Load all users and their notifications
      const usersSnap = await getDocs(collection(db, 'users'));
      const allNotifications: AppNotification[] = [];

      for (const userDoc of usersSnap.docs) {
        const notifsSnap = await getDocs(
          query(collection(db, `users/${userDoc.id}/notifications`), orderBy('createdAt', 'desc'))
        );
        for (const notifDoc of notifsSnap.docs) {
          allNotifications.push({
            id: notifDoc.id,
            ...notifDoc.data(),
            targetUserId: userDoc.id,
          } as AppNotification);
        }
      }

      setNotifications(allNotifications.sort((a, b) => {
        const dateA = a.createdAt?.toDate?.() || new Date(0);
        const dateB = b.createdAt?.toDate?.() || new Date(0);
        return dateB - dateA;
      }));
    } catch (e) {
      console.error('Error loading notifications:', e);
      setLoadError(true);
    }
    setLoading(false);
  };

  const handleSend = async () => {
    if (!form.title || !form.message) return;
    setSending(true);

    try {
      if (form.targetUserId) {
        // Send to specific user
        await addDoc(collection(db, `users/${form.targetUserId}/notifications`), {
          title: form.title,
          message: form.message,
          type: form.type,
          createdAt: serverTimestamp(),
          read: false,
        });
      } else {
        // Send to ALL users
        const usersSnap = await getDocs(collection(db, 'users'));
        const promises = usersSnap.docs.map(userDoc =>
          addDoc(collection(db, `users/${userDoc.id}/notifications`), {
            title: form.title,
            message: form.message,
            type: form.type,
            createdAt: serverTimestamp(),
            read: false,
          })
        );
        await Promise.all(promises);
      }

      setForm({ title: '', message: '', type: 'info', targetUserId: '' });
      setShowForm(false);
      loadNotifications();
    } catch (e) {
      console.error('Error sending notification:', e);
    }
    setSending(false);
  };

  const handleDelete = async (notifId: string, userId: string) => {
    if (!confirm('Supprimer cette notification ?')) return;
    try {
      await deleteDoc(doc(db, `users/${userId}/notifications/${notifId}`));
      loadNotifications();
    } catch (e) {
      console.error('Error deleting:', e);
    }
  };

  const typeIcons: Record<string, React.ReactNode> = { info: <Info size={17} />, update: <RefreshCw size={17} />, event: <PartyPopper size={17} />, warning: <TriangleAlert size={17} /> };
  const typeNames: Record<string, string> = { all: 'Toutes', info: 'Info', update: 'Mise à jour', event: 'Événement', warning: 'Avertissement' };

  const typeColor: Record<string, string> = {
    info: '#3b82f6',
    update: '#10b981',
    event: '#ffd700',
    warning: '#ef4444',
  };

  const filtered = filter === 'all' ? notifications : notifications.filter(n => n.type === filter);

  return (
    <div className="template-notifications">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: '4px 0 0' }}>
            Envoyez des notifications aux joueurs
          </p>
        </div>
        <button className="btn btn-primary" aria-expanded={showForm} onClick={() => setShowForm(!showForm)}
        >
          {showForm ? <><X size={16} /> Annuler</> : <><Plus size={16} /> Nouvelle notification</>}
        </button>
      </div>

      {!loading && !loadError && <div className="template-notification-stats">
        <div className="panel"><div><span>Notifications enregistrées</span><strong>{notifications.length.toLocaleString('fr')}</strong></div><Bell size={20} /></div>
        <div className="panel"><div><span>Destinataires distincts</span><strong>{new Set(notifications.flatMap(item => item.targetUserId ? [item.targetUserId] : [])).size.toLocaleString('fr')}</strong></div><Users size={20} /></div>
        <div className="panel"><div><span>Dernière notification</span><strong>{parseFirestoreDate(notifications[0]?.createdAt)?.toLocaleDateString('fr') ?? '—'}</strong><small>{notifications[0]?.title ?? 'Aucun envoi'}</small></div><Clock3 size={20} /></div>
      </div>}
      {/* Form */}
      {showForm && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 24,
          marginBottom: 24,
        }}>
          <h3 style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 16, marginTop: 0 }}>
            Envoyer une notification
          </h3>
          <div style={{ display: 'grid', gap: 12 }}>
            <div>
              <label style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Titre *
              </label>
              <input
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="Ex: Nouveau tournoi disponible !"
                style={{
                  width: '100%', padding: '10px 12px', background: 'var(--bg-input, #1a1a2e)',
                  border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13,
                }}
              />
            </div>
            <div>
              <label style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Message *
              </label>
              <textarea
                value={form.message}
                onChange={e => setForm({ ...form, message: e.target.value })}
                placeholder="Décrivez l'événement ou l'annonce..."
                rows={3}
                style={{
                  width: '100%', padding: '10px 12px', background: 'var(--bg-input, #1a1a2e)',
                  border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13,
                  resize: 'vertical', fontFamily: 'inherit',
                }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Type
                </label>
                <select
                  value={form.type}
                  onChange={e => setForm({ ...form, type: e.target.value })}
                  style={{
                    width: '100%', padding: '10px 12px', background: 'var(--bg-input, #1a1a2e)',
                    border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13,
                  }}
                >
                  <option value="info">Info</option>
                  <option value="update">Mise à jour</option>
                  <option value="event">Événement</option>
                  <option value="warning">Avertissement</option>
                </select>
              </div>
              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Destinataire (vide = tous)
                </label>
                <input
                  value={form.targetUserId}
                  onChange={e => setForm({ ...form, targetUserId: e.target.value })}
                  placeholder="User ID (optionnel)"
                  style={{
                    width: '100%', padding: '10px 12px', background: 'var(--bg-input, #1a1a2e)',
                    border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13,
                  }}
                />
              </div>
            </div>
            <button
              onClick={handleSend}
              disabled={sending || !form.title || !form.message}
              style={{
                padding: '10px 20px',
                background: sending || !form.title || !form.message
                  ? 'var(--bg-hover)'
                  : 'linear-gradient(135deg, #4169e1, #2b4bc9)',
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                fontWeight: 600,
                fontSize: 13,
                cursor: sending || !form.title || !form.message ? 'not-allowed' : 'pointer',
                opacity: sending || !form.title || !form.message ? 0.5 : 1,
                width: 'fit-content',
              }}
            >
              {sending ? 'Envoi…' : <><Send size={14} /> Envoyer</>}
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="studio-chipbar">
        {['all', 'info', 'update', 'event', 'warning'].map(f => (
          <button
            key={f} className="btn template-notification-filter" aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            style={{
              padding: '6px 14px',
              background: filter === f ? '#4169e1' : 'var(--bg-card)',
              border: `1px solid ${filter === f ? '#4169e1' : 'var(--border)'}`,
              borderRadius: 20,
              color: filter === f ? '#fff' : 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            {typeIcons[f]} {typeNames[f]}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</div>
      ) : loadError ? (
        <div className="panel studio-data-state" role="alert">Impossible de charger les notifications. <button className="btn btn-secondary btn-sm" onClick={loadNotifications}>Réessayer</button></div>
      ) : filtered.length === 0 ? (
        <div className="panel template-editorial-empty"><Bell size={32} /><strong>Aucune notification</strong><button className="btn btn-secondary" onClick={() => setShowForm(true)}><Plus size={16} /> Nouvelle notification</button></div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {filtered.map((notif, i) => (
            <div
              key={`${notif.targetUserId ?? 'all'}:${notif.id ?? i}`}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: 8,
                background: `${typeColor[notif.type] || '#3b82f6'}15`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, flexShrink: 0,
              }}>
                {typeIcons[notif.type] ?? typeIcons.info}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: 13 }}>{notif.title}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2 }}>{notif.message}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 4 }}>
                  {notif.targetUserId ? `→ ${notif.targetUserId}` : '→ Tous les utilisateurs'}
                  {parseFirestoreDate(notif.createdAt) && ` · ${parseFirestoreDate(notif.createdAt)?.toLocaleDateString('fr')}`}
                </div>
              </div>
              <span className="tag tag-green">Enregistrée</span>
              <button aria-label="Supprimer la notification"
                onClick={() => notif.id && notif.targetUserId && handleDelete(notif.id, notif.targetUserId)}
                style={{
                  background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer',
                  padding: 4, fontSize: 12, flexShrink: 0,
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
