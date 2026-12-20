import { CalendarRange, CalendarX, Coins, Flag, Megaphone, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { formatFirestorePeriod, toDatetimeLocal } from '../../utils/firestoreDates';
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
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editAnnouncement, setEditAnnouncement] = useState<IAnnouncement | null>(null);

  useEffect(() => { loadAnnouncements(); }, []);

  const loadAnnouncements = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const snap = await getDocs(collection(db, 'announcements'));
      setAnnouncements(snap.docs.map(d => ({ id: d.id, ...d.data() } as IAnnouncement)));
    } catch (e) { logger.error(e); setFailed(true); }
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

  const visible = announcements.filter(item => {
    const text = `${item.title} ${item.message ?? ''}`.toLocaleLowerCase('fr');
    return text.includes(search.trim().toLocaleLowerCase('fr')) &&
      (priorityFilter === 'all' || String(item.priority ?? 3) === priorityFilter) &&
      (statusFilter === 'all' || Boolean(item.enabled) === (statusFilter === 'active'));
  });
  const filtered = Boolean(search || priorityFilter !== 'all' || statusFilter !== 'all');

  return (
    <div className="template-editorial">
      <div className="page-header">
        <div>
          <h2 className="page-title">Annonces</h2>
          <p className="page-subtitle">{announcements.length} annonces</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditAnnouncement(null); setShowForm(true); }}>
          <Plus size={17} /> Nouvelle annonce
        </button>
      </div>

      <div className="toolbar studio-filterbar template-editorial-filters" aria-label="Filtres des annonces">
        <label className="template-search-field"><Search size={17} /><input className="form-input" placeholder="Rechercher une annonce…" aria-label="Rechercher une annonce" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <select className="form-select" aria-label="Priorité" value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)}><option value="all">Priorité</option><option value="1">Haute</option><option value="2">Moyenne</option><option value="3">Basse</option></select>
        <select className="form-select" aria-label="Statut" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">Statut</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
        <div className="toolbar-spacer" /><button className="btn btn-secondary" disabled={!filtered} onClick={() => { setSearch(''); setPriorityFilter('all'); setStatusFilter('all'); }}><X size={16} /> Effacer</button>
      </div>
      <div className="panel studio-table" tabIndex={0} aria-label="Liste">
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
            ) : failed ? (
              <tr><td colSpan={6} className="studio-data-state"><span role="alert">Impossible de charger les annonces.</span> <button className="btn btn-secondary" onClick={loadAnnouncements}><RefreshCw size={15} /> Réessayer</button></td></tr>
            ) : visible.length === 0 ? (
              <tr><td colSpan={6}><div className="template-editorial-empty"><Megaphone size={30} /><strong>{filtered ? 'Aucune annonce correspondante' : 'Aucune annonce'}</strong>{!filtered && <button className="btn btn-secondary" onClick={() => { setEditAnnouncement(null); setShowForm(true); }}><Plus size={16} /> Nouvelle annonce</button>}</div></td></tr>
            ) : visible.map(a => (
              <tr key={a.id} className={a.priority === 1 ? "template-priority-high" : undefined}>
                <td className="row-primary">{a.title}</td>
                <td style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.message || '—'}</td>
                <td style={{ fontSize: 12, color: '#94a3b8' }}>
                  <span className="template-period-cell"><CalendarRange size={15} /> {a.startDate || a.endDate ? formatFirestorePeriod(a.startDate, a.endDate) : 'Permanent'}</span>
                </td>
                <td><span className={`tag ${a.priority === 1 ? 'tag-red' : a.priority === 2 ? 'tag-gold' : 'tag-blue'}`}>
                  <Flag size={13} /> {a.priority === 1 ? 'Haute' : a.priority === 2 ? 'Moyenne' : 'Basse'}
                </span></td>
                <td><span className={`tag ${a.enabled ? 'tag-green' : 'tag-red'}`}>{a.enabled ? 'Active' : 'Inactive'}</span></td>
                <td>
                  <button className="btn template-edit-btn btn-sm" onClick={() => { setEditAnnouncement(a); setShowForm(true); }}><Pencil size={14} /> Modifier</button>
                  {canDelete && (
                    <button className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(a.id)}><Trash2 size={14} /> Supprimer</button>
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
