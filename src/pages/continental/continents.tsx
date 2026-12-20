import { Globe2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CONTINENTS } from '../../config/continentalData';
import { glass } from '../../styles/glass';

interface ContinentDoc { id: string; name: string; emoji: string; color: number; description: string; order: number; enabled: boolean; }

export const ContinentsPage: React.FC = () => {
  const [docs, setDocs] = useState<ContinentDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<ContinentDoc | null>(null);
  const [questionCounts, setQuestionCounts] = useState<Record<string, number>>({});

  useEffect(() => { loadDocs(); }, []);

  const loadDocs = async () => {
    setLoading(true);
    try {
      const [contSnap, qSnap] = await Promise.all([
        getDocs(collection(db, 'continents')).catch(() => ({ docs: [] })),
        getDocs(collection(db, 'questions')).catch(() => ({ docs: [] })),
      ]);

      const counts: Record<string, number> = {};
      qSnap.docs.forEach(d => {
        const q = d.data();
        if (q.continentId) counts[q.continentId] = (counts[q.continentId] || 0) + 1;
      });
      setQuestionCounts(counts);

      if (contSnap.docs.length > 0) {
        setDocs(contSnap.docs.map(d => ({ id: d.id, ...d.data() } as ContinentDoc)));
      } else {
        // Initialize from static data
        setDocs(CONTINENTS.map((c, i) => ({
          id: c.id, name: c.name, emoji: c.emoji,
          color: parseInt(c.color.replace('#', ''), 16) | 0xFF000000,
          description: c.description, order: i, enabled: true,
        })));
      }
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const handleSave = async (data: Partial<ContinentDoc>) => {
    if (editItem) {
      await updateDoc(doc(db, 'continents', editItem.id), data);
    } else {
      await addDoc(collection(db, 'continents'), { ...data, createdAt: new Date().toISOString() });
    }
    setShowForm(false); setEditItem(null); loadDocs();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce continent ?')) return;
    await deleteDoc(doc(db, 'continents', id));
    loadDocs();
  };

  const handleToggle = async (item: ContinentDoc) => {
    await updateDoc(doc(db, 'continents', item.id), { enabled: !item.enabled });
    loadDocs();
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 className="page-title studio-subpage-title"><Globe2 className="template-section-icon" size={24} aria-hidden="true" /> Continents
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Gérez les continents du Mode Continental</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setShowForm(true); }}>+ Nouveau continent</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
          {docs.sort((a, b) => a.order - b.order).map((c, i) => (
            <div key={c.id} className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(i * 0.05), opacity: c.enabled ? 1 : 0.6 }}>
              <div className="studio-subpage-glow" style={glass.glow(`#${c.color?.toString(16).padStart(6, '0') || '8b5cf6'}`)} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span style={{ fontSize: 36 }}>{c.emoji}</span>
                  <div>
                    <div style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>{c.name}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{c.id}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn btn-ghost" style={{ padding: '4px' }} title="Modifier" onClick={() => { setEditItem(c); setShowForm(true); }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffd700"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z"/></svg>
                  </button>
                  <button className="btn btn-ghost" style={{ padding: '4px' }} title="Supprimer" onClick={() => handleDelete(c.id)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#ef4444"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                  </button>
                </div>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5, marginBottom: 16 }}>{c.description}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="tag tag-blue">{questionCounts[c.id] || 0} questions</span>
                <span className="tag tag-green">{CONTINENTS.find(ct => ct.id === c.id)?.countries.length || 0} pays</span>
                <span className={`tag ${c.enabled ? 'tag-green' : 'tag-red'}`}>{c.enabled ? 'Actif' : 'Inactif'}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && <ContinentForm item={editItem} onSave={handleSave} onClose={() => { setShowForm(false); setEditItem(null); }} />}
    </div>
  );
};

const ContinentForm: React.FC<{ item: ContinentDoc | null; onSave: (d: Partial<ContinentDoc>) => void; onClose: () => void }> = ({ item, onSave, onClose }) => {
  const [name, setName] = useState(item?.name || '');
  const [emoji, setEmoji] = useState(item?.emoji || '🌍');
  const [color, setColor] = useState(`#${(item?.color || 0x8b5cf6).toString(16).padStart(6, '0')}`);
  const [description, setDescription] = useState(item?.description || '');
  const [order, setOrder] = useState(item?.order || 0);
  const [enabled, setEnabled] = useState(item?.enabled ?? true);

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(), emoji, color: parseInt(color.replace('#', ''), 16) | 0xFF000000,
      description: description.trim(), order, enabled,
    });
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div className="dialog-header">
          <h3 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>{item ? 'Modifier' : 'Nouveau'} continent</h3>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>
        <div className="dialog-body">
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Nom</label>
              <input className="form-input" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="form-group" style={{ width: 80 }}>
              <label className="form-label">Emoji</label>
              <input className="form-input" value={emoji} onChange={e => setEmoji(e.target.value)} style={{ textAlign: 'center', fontSize: 20 }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Couleur</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ width: 40, height: 40, border: 'none', borderRadius: 8, cursor: 'pointer' }} />
                <input className="form-input" value={color} onChange={e => setColor(e.target.value)} />
              </div>
            </div>
            <div className="form-group" style={{ width: 100 }}>
              <label className="form-label">Ordre</label>
              <input className="form-input" type="number" value={order} onChange={e => setOrder(parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={description} onChange={e => setDescription(e.target.value)} rows={2} />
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
          <button className="btn btn-primary" onClick={handleSave}>{item ? 'Enregistrer' : 'Créer'}</button>
        </div>
      </div>
    </div>
  );
};
