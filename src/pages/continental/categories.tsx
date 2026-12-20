import { Pencil, Trash2 } from 'lucide-react';
import { Shapes } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CONTINENTS, CONTINENTAL_CATS } from '../../config/continentalData';
import { glass } from '../../styles/glass';

interface CatDoc { id: string; name: string; icon: string; color: number; description: string; order: number; enabled: boolean; countryIds: string[]; questionCount: number; }

export const ContinentalCategoriesPage: React.FC = () => {
  const [docs, setDocs] = useState<CatDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<CatDoc | null>(null);

  useEffect(() => { loadDocs(); }, []);

  const loadDocs = async () => {
    setLoading(true);
    try {
      const [catSnap, qSnap] = await Promise.all([
        getDocs(collection(db, 'country_categories')).catch(() => ({ docs: [] })),
        getDocs(collection(db, 'questions')).catch(() => ({ docs: [] })),
      ]);

      const questions = qSnap.docs.map(d => d.data());
      const counts: Record<string, number> = {};
      questions.filter(q => q.continentId).forEach(q => {
        if (typeof q.category !== 'string' || !q.category) return;
        counts[q.category] = (counts[q.category] || 0) + 1;
        const prefix = q.countryId ? `${q.countryId}_` : '';
        if (prefix && q.category.startsWith(prefix)) {
          const suffix = q.category.slice(prefix.length);
          counts[suffix] = (counts[suffix] || 0) + 1;
        }
      });
      const stored = catSnap.docs.map(d => ({ ...d.data(), id: d.id, questionCount: counts[d.id] ?? 0 } as CatDoc));
      const configured = new Set(stored.map(category => category.id));
      const defaults = CONTINENTAL_CATS.map((id, i) => ({
        id, name: id.charAt(0).toUpperCase() + id.slice(1), icon: '',
        color: [0x8b5cf6, 0x10b981, 0xf59e0b, 0x3b82f6, 0xef4444, 0x06b6d4, 0xec4899, 0xf97316][i],
        description: '', order: i, enabled: true, countryIds: [], questionCount: counts[id] || 0,
      })).filter(category => !configured.has(category.id));
      setDocs([...defaults, ...stored]);
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const handleSave = async (data: Partial<CatDoc>) => {
    if (editItem?.id && CONTINENTAL_CATS.includes(editItem.id)) {
      // Can't edit static categories, create new
      await addDoc(collection(db, 'country_categories'), { ...data, createdAt: new Date().toISOString() });
    } else if (editItem) {
      await updateDoc(doc(db, 'country_categories', editItem.id), data);
    } else {
      await addDoc(collection(db, 'country_categories'), { ...data, createdAt: new Date().toISOString() });
    }
    setShowForm(false); setEditItem(null); loadDocs();
  };

  const handleDelete = async (id: string) => {
    if (CONTINENTAL_CATS.includes(id)) { alert('Catégorie statique — supprimez-la depuis le code Flutter'); return; }
    if (!confirm('Supprimer cette catégorie ?')) return;
    await deleteDoc(doc(db, 'country_categories', id));
    loadDocs();
  };

  const handleToggle = async (item: CatDoc) => {
    await updateDoc(doc(db, 'country_categories', item.id), { enabled: !item.enabled });
    loadDocs();
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 className="page-title studio-subpage-title"><Shapes className="template-section-icon" size={24} aria-hidden="true" /> Catégories Continental
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{docs.length} catégories • Associez des catégories à des pays</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setShowForm(true); }}>+ Nouvelle catégorie</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 16 }}>
          {docs.sort((a, b) => a.order - b.order).map((c, i) => (
            <div key={c.id} className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(i * 0.05), opacity: c.enabled ? 1 : 0.6 }}>
              <div className="studio-subpage-glow" style={glass.glow(`#${c.color?.toString(16).padStart(6, '0') || '8b5cf6'}`)} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `#${c.color?.toString(16).padStart(6, '0') || '8b5cf6'}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: `#${c.color?.toString(16).padStart(6, '0') || '8b5cf6'}`, fontSize: 20 }}>
                    <Shapes size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 700, textTransform: 'capitalize' }}>{c.name}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{c.id}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button type="button" aria-label="Modifier" className="btn btn-ghost studio-icon-action" style={{ padding: '4px' }} onClick={() => { setEditItem(c); setShowForm(true); }}>
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                  {!CONTINENTAL_CATS.includes(c.id) && (
                    <button type="button" aria-label="Supprimer" className="btn btn-ghost studio-icon-action studio-icon-action-danger" style={{ padding: '4px' }} onClick={() => handleDelete(c.id)}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="tag tag-blue">{c.questionCount} questions</span>
                <span className="tag tag-cyan">{c.countryIds?.length || 0} pays</span>
                <span className={`tag ${c.enabled ? 'tag-green' : 'tag-red'}`}>{c.enabled ? 'Active' : 'Inactive'}</span>
                {CONTINENTAL_CATS.includes(c.id) && <span className="tag tag-orange">Statique</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && <CategoryForm item={editItem} onSave={handleSave} onClose={() => { setShowForm(false); setEditItem(null); }} />}
    </div>
  );
};

const CategoryForm: React.FC<{ item: CatDoc | null; onSave: (d: Partial<CatDoc>) => void; onClose: () => void }> = ({ item, onSave, onClose }) => {
  const [name, setName] = useState(item?.name || '');
  const [icon, setIcon] = useState(item?.icon || '📚');
  const [color, setColor] = useState(`#${(item?.color || 0x8b5cf6).toString(16).padStart(6, '0')}`);
  const [description, setDescription] = useState(item?.description || '');
  const [order, setOrder] = useState(item?.order || 0);
  const [enabled, setEnabled] = useState(item?.enabled ?? true);
  const [countryIds, setCountryIds] = useState<string[]>(item?.countryIds || []);

  const toggleCountry = (id: string) => {
    setCountryIds(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const handleSave = () => {
    if (!name.trim()) return;
    const id = item?.id || name.trim().toLowerCase().replace(/\s/g, '_');
    onSave({
      id, name: name.trim(), icon, color: parseInt(color.replace('#', ''), 16) | 0xFF000000,
      description: description.trim(), order, enabled, countryIds,
    });
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
        <div className="dialog-header">
          <h3 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>{item ? 'Modifier' : 'Nouvelle'} catégorie</h3>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>
        <div className="dialog-body" style={{ maxHeight: 600 }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Nom</label>
              <input className="form-input" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="form-group" style={{ width: 80 }}>
              <label className="form-label">Icône</label>
              <input className="form-input" value={icon} onChange={e => setIcon(e.target.value)} style={{ textAlign: 'center', fontSize: 20 }} />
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
            <label className="form-label">Pays associés</label>
            <div style={{ maxHeight: 200, overflowY: 'auto', background: 'var(--bg-input)', borderRadius: 10, padding: 12, border: '1px solid var(--border)' }}>
              {CONTINENTS.map(c => (
                <div key={c.id} style={{ marginBottom: 12 }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', marginBottom: 6 }}>{c.emoji} {c.name}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {c.countries.map(country => (
                      <button key={country} className="btn" onClick={() => toggleCountry(country)} style={{
                        padding: '4px 8px', fontSize: 11,
                        background: countryIds.includes(country) ? 'rgba(65,105,225,0.15)' : 'var(--bg-card)',
                        border: `1px solid ${countryIds.includes(country) ? '#4169e1' : 'var(--border)'}`,
                        color: countryIds.includes(country) ? '#4169e1' : 'var(--text-muted)',
                      }}>
                        {country.replace(/_/g, ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Statut</label>
            <select className="form-select" value={enabled ? 'true' : 'false'} onChange={e => setEnabled(e.target.value === 'true')}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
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
