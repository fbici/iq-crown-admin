import { CalendarRange, CalendarX, Coins, Flag, Megaphone, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { formatFirestorePeriod, parseFirestoreDate, toDatetimeLocal } from '../../utils/firestoreDates';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { stripHtml } from '../../utils/validation';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc as getDocFn } from 'firebase/firestore';
import { db, auth } from '../../config/firebase';
import { IEvent } from '../../interfaces';
import { useCanDelete } from '../../context/AdminContext';

export const EventsList: React.FC = () => {
  const canDelete = useCanDelete();
  const [events, setEvents] = useState<IEvent[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editEvent, setEditEvent] = useState<IEvent | null>(null);

  useEffect(() => { loadEvents(); }, []);

  const loadEvents = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const snap = await getDocs(collection(db, 'events'));
      setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() } as IEvent)));
    } catch (e) { logger.error(e); setFailed(true); }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cet événement ?')) return;
    try {
      const eDoc = await getDocFn(doc(db, 'events', id));
      const eData = eDoc.exists() ? eDoc.data() : null;
      await deleteDoc(doc(db, 'events', id));
      await addDoc(collection(db, 'audit_logs'), {
        admin: auth.currentUser?.email || 'unknown',
        action: 'delete',
        entity: 'event',
        entityId: id,
        oldValue: eData,
        timestamp: new Date().toISOString(),
      });
    } catch (e) { logger.error(e); }
    loadEvents();
  };

  const archived = events.filter(item => (parseFirestoreDate(item.endDate)?.getTime() ?? Infinity) < Date.now());
  const current = events.filter(item => !archived.includes(item));

  return (
    <div className="template-editorial">
      <div className="page-header">
        <div>
          <h2 className="page-title">Événements</h2>
          <p className="page-subtitle">{events.length} événements</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditEvent(null); setShowForm(true); }}>
          <Plus size={17} /> Nouvel événement
        </button>
      </div>

      <div className="panel studio-table" tabIndex={0} aria-label="Liste">
        <table className="data-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Description</th>
              <th>Période</th>
              <th>XP Bonus</th>
              <th>Coins Bonus</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Chargement...</td></tr>
            ) : failed ? (
              <tr><td colSpan={7} className="studio-data-state"><span role="alert">Impossible de charger les événements.</span> <button className="btn btn-secondary" onClick={loadEvents}><RefreshCw size={15} /> Réessayer</button></td></tr>
            ) : current.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Aucun événement</td></tr>
            ) : current.map(e => (
              <tr key={e.id}>
                <td className="row-primary">{e.title}</td>
                <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.description || '—'}</td>
                <td style={{ fontSize: 12, color: '#94a3b8' }}>
                  <span className="template-period-cell"><CalendarRange size={15} /> {e.startDate || e.endDate ? formatFirestorePeriod(e.startDate, e.endDate) : 'Permanent'}</span>
                </td>
                <td><span className="tag tag-gold">+{e.bonusXp || 0} XP</span></td>
                <td><span className="tag tag-gold"><Coins size={13} /> +{e.bonusCoins || 0}</span></td>
                <td><span className={`tag ${e.enabled ? 'tag-green' : 'tag-red'}`}>{e.enabled ? 'Actif' : 'Inactif'}</span></td>
                <td>
                  <button className="btn template-edit-btn btn-sm" onClick={() => { setEditEvent(e); setShowForm(true); }}><Pencil size={14} /> Modifier</button>
                  {canDelete && (
                    <button className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(e.id)}><Trash2 size={14} /> Supprimer</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && !failed && <section className="template-archives" aria-labelledby="event-archives-title">
        <h3 id="event-archives-title">Historique et archives ({archived.length})</h3>
        <div className="panel">{archived.length ? <ul className="template-archive-list">{archived.map(item => <li key={item.id}><strong>{item.title}</strong><span>{formatFirestorePeriod(item.startDate, item.endDate)}</span><button className="btn btn-secondary btn-sm" onClick={() => { setEditEvent(item); setShowForm(true); }}><Pencil size={14} /> Modifier</button></li>)}</ul> : <div className="template-editorial-empty"><CalendarX size={36} /><strong>Aucun événement</strong><span>Aucun événement historique pour le moment.</span><button className="btn btn-secondary" onClick={() => { setEditEvent(null); setShowForm(true); }}><Plus size={16} /> Créer un événement</button></div>}</div>
      </section>}
      {showForm && <EventFormDialog event={editEvent} onClose={() => { setShowForm(false); setEditEvent(null); }} onSaved={() => { setShowForm(false); setEditEvent(null); loadEvents(); }} />}
    </div>
  );
};



const EventFormDialog: React.FC<{ event: IEvent | null; onClose: () => void; onSaved: () => void }> = ({ event, onClose, onSaved }) => {
  const [title, setTitle] = useState(event?.title || '');
  const [description, setDescription] = useState(event?.description || '');
  const [bonusXp, setBonusXp] = useState(event?.bonusXp || 0);
  const [bonusCoins, setBonusCoins] = useState(event?.bonusCoins || 0);
  const [enabled, setEnabled] = useState(event?.enabled ?? true);
  const [startDate, setStartDate] = useState(toDatetimeLocal(event?.startDate));
  const [endDate, setEndDate] = useState(toDatetimeLocal(event?.endDate));
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    const data = {
      title: stripHtml(title.trim()), description: stripHtml(description.trim()),
      bonusXp, bonusCoins, enabled,
      startDate: startDate ? new Date(startDate).toISOString() : null,
      endDate: endDate ? new Date(endDate).toISOString() : null,
      updatedAt: new Date().toISOString(),
    };
    if (event) { await updateDoc(doc(db, 'events', event.id), data); }
    else { await addDoc(collection(db, 'events'), { ...data, createdAt: new Date().toISOString() }); }
    setSaving(false);
    onSaved();
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div className="dialog-header">
          <h3 style={{ color: '#f1f5f9', fontSize: 18, fontWeight: 700 }}>{event ? 'Modifier' : 'Nouvel'} événement</h3>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>
        <div className="dialog-body">
          <div className="form-group">
            <label className="form-label">Titre</label>
            <input className="form-input" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={description} onChange={e => setDescription(e.target.value)} rows={2} />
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
              <label className="form-label">XP Bonus</label>
              <input className="form-input" type="number" value={bonusXp} onChange={e => setBonusXp(parseInt(e.target.value) || 0)} />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Coins Bonus</label>
              <input className="form-input" type="number" value={bonusCoins} onChange={e => setBonusCoins(parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Statut</label>
            <select className="form-select" value={enabled ? 'true' : 'false'} onChange={e => setEnabled(e.target.value === 'true')}>
              <option value="true">Actif</option>
              <option value="false">Inactif</option>
            </select>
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
