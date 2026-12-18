import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { stripHtml } from '../../utils/validation';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc as getDocFn } from 'firebase/firestore';
import { db, auth } from '../../config/firebase';
import { IAnnouncement } from '../../interfaces';
import { useCanDelete } from '../../context/AdminContext';

export const AnnouncementsList: React.FC = () => {
  const canDelete = useCanDelete();
  const [announcements, setAnnouncements] = useState<IAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editAnnouncement, setEditAnnouncement] = useState<IAnnouncement | null>(null);

  useEffect(() => { loadAnnouncements(); }, []);

  const loadAnnouncements = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'announcements'));
      setAnnouncements(snap.docs.map(d => ({ id: d.id, ...d.data() } as IAnnouncement)));
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette annonce ?')) return;
    try {
      const aDoc = await getDocFn(doc(db, 'announcements', id));
      const aData = aDoc.exists() ? aDoc.data() : null;
      await deleteDoc(doc(db, 'announcements', id));
      await addDoc(collection(db, 'audit_logs'), {
        admin: auth.currentUser?.email || 'unknown',
        action: 'delete',
        entity: 'announcement',
        entityId: id,
        oldValue: aData,
        timestamp: new Date().toISOString(),
      });
    } catch (e) { logger.error(e); }
    loadAnnouncements();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h2 style={{ color: '#f1f5f9', fontSize: 22, fontWeight: 700 }}>Annonces</h2>
          <p style={{ color: '#64748b', fontSize: 13 }}>{announcements.length} annonces</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditAnnouncement(null); setShowForm(true); }}>
          + Nouvelle annonce
        </button>
      </div>

      <div style={{ background: '#16162a', border: '1px solid #1e293b', borderRadius: 16, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Message</th>
              <th>Période</th>
              <th>Priorité</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Chargement...</td></tr>
            ) : announcements.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Aucune annonce</td></tr>
            ) : announcements.map(a => (
              <tr key={a.id}>
                <td className="row-primary">{a.title}</td>
                <td style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.message || '—'}</td>
                <td style={{ fontSize: 12, color: '#94a3b8' }}>
                  {a.startDate ? new Date(a.startDate).toLocaleDateString('fr') : '—'}
                  {a.startDate && a.endDate ? ' → ' : ''}
                  {a.endDate ? new Date(a.endDate).toLocaleDateString('fr') : ''}
                  {!a.startDate && !a.endDate && 'Permanent'}
                </td>
                <td><span className={`tag ${a.priority === 1 ? 'tag-red' : a.priority === 2 ? 'tag-gold' : 'tag-blue'}`}>
                  {a.priority === 1 ? 'Haute' : a.priority === 2 ? 'Moyenne' : 'Basse'}
                </span></td>
                <td><span className={`tag ${a.enabled ? 'tag-green' : 'tag-red'}`}>{a.enabled ? 'Active' : 'Inactive'}</span></td>
                <td>
                  <button className="btn btn-ghost" onClick={() => { setEditAnnouncement(a); setShowForm(true); }}>Modifier</button>
                  {canDelete && (
                    <button className="btn btn-ghost" style={{ color: '#ef4444' }} onClick={() => handleDelete(a.id)}>Supprimer</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && <AnnouncementFormDialog announcement={editAnnouncement} onClose={() => { setShowForm(false); setEditAnnouncement(null); }} onSaved={() => { setShowForm(false); setEditAnnouncement(null); loadAnnouncements(); }} />}
    </div>
  );
};

const toDatetimeLocal = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toISOString().slice(0, 16);
};

const AnnouncementFormDialog: React.FC<{ announcement: IAnnouncement | null; onClose: () => void; onSaved: () => void }> = ({ announcement, onClose, onSaved }) => {
  const [title, setTitle] = useState(announcement?.title || '');
  const [message, setMessage] = useState(announcement?.message || '');
  const [priority, setPriority] = useState(announcement?.priority || 3);
  const [enabled, setEnabled] = useState(announcement?.enabled ?? true);
  const [startDate, setStartDate] = useState(toDatetimeLocal(announcement?.startDate));
  const [endDate, setEndDate] = useState(toDatetimeLocal(announcement?.endDate));
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    const data = {
      title: stripHtml(title.trim()), message: stripHtml(message.trim()), priority, enabled,
      startDate: startDate ? new Date(startDate).toISOString() : null,
      endDate: endDate ? new Date(endDate).toISOString() : null,
      updatedAt: new Date().toISOString(),
    };
    if (announcement) { await updateDoc(doc(db, 'announcements', announcement.id), data); }
    else { await addDoc(collection(db, 'announcements'), { ...data, createdAt: new Date().toISOString() }); }
    setSaving(false);
    onSaved();
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div className="dialog-header">
          <h3 style={{ color: '#f1f5f9', fontSize: 18, fontWeight: 700 }}>{announcement ? 'Modifier' : 'Nouvelle'} annonce</h3>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>
        <div className="dialog-body">
          <div className="form-group">
            <label className="form-label">Titre</label>
            <input className="form-input" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Message</label>
            <textarea className="form-textarea" value={message} onChange={e => setMessage(e.target.value)} rows={3} />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Date de début</label>
              <input className="form-input" type="datetime-local" value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Date de fin</label>
              <input className="form-input" type="datetime-local" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Priorité</label>
              <select className="form-select" value={priority} onChange={e => setPriority(parseInt(e.target.value))}>
                <option value={1}>Haute</option>
                <option value={2}>Moyenne</option>
                <option value={3}>Basse</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Statut</label>
              <select className="form-select" value={enabled ? 'true' : 'false'} onChange={e => setEnabled(e.target.value === 'true')}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
        </div>
        <div className="dialog-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? '...' : 'Enregistrer'}</button>
        </div>
      </div>
    </div>
  );
};
