import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { glass } from '../../styles/glass';
import { useTheme } from '../../hooks/useTheme';

interface SeasonDoc { id: string; name: string; number: number; startDate: string; endDate: string; status: string; description: string; }

export const SeasonsPage: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';
  const [seasons, setSeasons] = useState<SeasonDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<SeasonDoc | null>(null);

  useEffect(() => { loadSeasons(); }, []);

  const loadSeasons = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'seasons'));
      setSeasons(snap.docs.map(d => ({ id: d.id, ...d.data() } as SeasonDoc)));
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const handleSave = async (data: Partial<SeasonDoc>) => {
    if (editItem) { await updateDoc(doc(db, 'seasons', editItem.id), data); }
    else { await addDoc(collection(db, 'seasons'), { ...data, createdAt: new Date().toISOString() }); }
    setShowForm(false); setEditItem(null); loadSeasons();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette saison ?')) return;
    await deleteDoc(doc(db, 'seasons', id));
    loadSeasons();
  };

  const statusTag = (s: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      upcoming: { label: 'À venir', cls: 'tag-blue' }, active: { label: 'Active', cls: 'tag-green' }, ended: { label: 'Terminée', cls: 'tag-gold' },
    };
    const t = map[s] || { label: s, cls: 'tag-violet' };
    return <span className={`tag ${t.cls}`}>{t.label}</span>;
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: isLight ? '#0f172a' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 28 }}>📅</span> Saisons
          </h2>
          <p style={{ color: isLight ? 'var(--text-secondary)' : 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{seasons.length} saisons</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setShowForm(true); }}>+ Nouvelle saison</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
        {seasons.sort((a, b) => b.number - a.number).map((s, i) => (
          <div key={s.id} style={{
            background: isLight ? '#ffffff' : glass.card.background,
            border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(65,105,225,0.15)'}`,
            borderRadius: 16, padding: 20, position: 'relative', overflow: 'hidden',
            ...glass.slideIn(i * 0.05),
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <div style={{ color: isLight ? '#0f172a' : 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>{s.name}</div>
                <div style={{ color: isLight ? 'var(--text-secondary)' : 'var(--text-muted)', fontSize: 12, marginTop: 2 }}>Saison #{s.number}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {statusTag(s.status)}
                <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => { setEditItem(s); setShowForm(true); }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffd700"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z"/></svg>
                </button>
                <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => handleDelete(s.id)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#ef4444"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                </button>
              </div>
            </div>
            {s.description && <div style={{ color: isLight ? '#475569' : 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>{s.description}</div>}
            <div style={{ display: 'flex', gap: 12, fontSize: 12, color: isLight ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
              <span>{s.startDate ? new Date(s.startDate).toLocaleDateString('fr') : '—'} → {s.endDate ? new Date(s.endDate).toLocaleDateString('fr') : '—'}</span>
            </div>
          </div>
        ))}
      </div>

      {showForm && <SeasonForm item={editItem} onSave={handleSave} onClose={() => { setShowForm(false); setEditItem(null); }} />}
    </div>
  );
};

const SeasonForm: React.FC<{ item: SeasonDoc | null; onSave: (d: Partial<SeasonDoc>) => void; onClose: () => void }> = ({ item, onSave, onClose }) => {
  const theme = useTheme();
  const isLight = theme === 'light';
  const [name, setName] = useState(item?.name || '');
  const [number, setNumber] = useState(item?.number || 1);
  const [startDate, setStartDate] = useState(item?.startDate?.slice(0, 10) || '');
  const [endDate, setEndDate] = useState(item?.endDate?.slice(0, 10) || '');
  const [status, setStatus] = useState(item?.status || 'upcoming');
  const [description, setDescription] = useState(item?.description || '');

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div className="dialog-header">
          <h3 style={{ color: isLight ? '#0f172a' : 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>{item ? 'Modifier' : 'Nouvelle'} saison</h3>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>
        <div className="dialog-body">
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}><label className="form-label">Nom</label><input className="form-input" value={name} onChange={e => setName(e.target.value)} /></div>
            <div className="form-group" style={{ width: 100 }}><label className="form-label">Numéro</label><input className="form-input" type="number" value={number} onChange={e => setNumber(parseInt(e.target.value) || 1)} /></div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}><label className="form-label">Date début</label><input className="form-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
            <div className="form-group" style={{ flex: 1 }}><label className="form-label">Date fin</label><input className="form-input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
          </div>
          <div className="form-group"><label className="form-label">Statut</label>
            <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="upcoming">À venir</option><option value="active">Active</option><option value="ended">Terminée</option>
            </select>
          </div>
          <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={description} onChange={e => setDescription(e.target.value)} rows={2} /></div>
        </div>
        <div className="dialog-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={() => onSave({ name, number, startDate, endDate, status, description })}>{item ? 'Enregistrer' : 'Créer'}</button>
        </div>
      </div>
    </div>
  );
};
