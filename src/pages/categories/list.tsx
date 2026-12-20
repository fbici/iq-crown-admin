import { useEditorDialog } from '../../hooks/useEditorDialog';
import { BookOpen, BriefcaseBusiness, ChevronLeft, ChevronRight, Clapperboard, Cpu, Eye, Gamepad2, Globe2, Landmark, Map, Palette, PawPrint, Pencil, Plus, Rocket, Shapes, Trash2, Trophy, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { stripHtml, validateForm, validateRequired, validateLength } from '../../utils/validation';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc as getDocFn } from 'firebase/firestore';
import { db, auth } from '../../config/firebase';
import { ICategory } from '../../interfaces';
import { CONTINENTS, STANDARD_CATS, CONTINENTAL_CATS } from '../../config/continentalData';
import { useCanDelete } from '../../context/AdminContext';
import { useTheme } from '../../hooks/useTheme';

// ─── Main Component ─────────────────────────────────

export const CategoryList: React.FC = () => {
  const canDelete = useCanDelete();
  const theme = useTheme();
  const isLight = theme === 'light';
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [page, setPage] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'standard' | 'continental'>('standard');
  const [showForm, setShowForm] = useState(false);
  const [editCategory, setEditCategory] = useState<ICategory | null>(null);
  const [viewCategory, setViewCategory] = useState<ICategory | null>(null);
  const [expandedContinent, setExpandedContinent] = useState<string | null>(null);
  const [expandedCountry, setExpandedCountry] = useState<string | null>(null);

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const snap = await getDocs(collection(db, 'categories'));
      setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() } as ICategory)));
    } catch (e) { logger.error(e); setFailed(true); }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette catégorie ?')) return;
    try {
      const cDoc = await getDocFn(doc(db, 'categories', id));
      const cData = cDoc.exists() ? cDoc.data() : null;
      await deleteDoc(doc(db, 'categories', id));
      await addDoc(collection(db, 'audit_logs'), {
        admin: auth.currentUser?.email || 'unknown',
        action: 'delete',
        entity: 'category',
        entityId: id,
        oldValue: cData,
        timestamp: new Date().toISOString(),
      });
    } catch (e) { logger.error(e); }
    loadCategories();
  };

  const pages = Math.max(1, Math.ceil(categories.length / 12));
  const current = Math.min(page, pages - 1);
  const maxQuestions = categories.reduce((max, category) => Math.max(max, category.questionCount ?? 0), 1);
  const categoryIcons = [
    [/animal/i, PawPrint], [/art/i, Palette], [/basket|foot|sport/i, Trophy], [/business|économie/i, BriefcaseBusiness],
    [/cinéma|film/i, Clapperboard], [/culture|littérature/i, BookOpen], [/espace|astronomie/i, Rocket],
    [/géo/i, Map], [/histoire/i, Landmark], [/informatique/i, Cpu], [/jeux/i, Gamepad2],
  ] as const;
  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Catégories</h2>
          <p style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 13 }}>Gérez les catégories par mode de jeu</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditCategory(null); setShowForm(true); }}>
          <Plus size={16} />
          Nouvelle catégorie
        </button>
      </div>

      <div className="template-categories-tabs" role="group" aria-label="Mode de jeu">
        <button className="btn" aria-pressed={tab === 'standard'} onClick={() => setTab('standard')}>Standard (Quiz / Millionnaire / Défi)</button>
        <button className="btn" aria-pressed={tab === 'continental'} onClick={() => setTab('continental')}>Continental (Par continent)</button>
      </div>

      {tab === 'standard' ? (
        <>
          <div className="studio-category-grid template-categories-grid">
            {loading ? <div className="studio-data-state" role="status">Chargement…</div>
              : failed ? <div className="studio-data-state" role="alert">Impossible de charger les catégories. <button className="btn btn-secondary btn-sm" onClick={loadCategories}>Réessayer</button></div>
              : categories.length === 0 ? <div className="studio-data-state">Aucune catégorie</div>
              : categories.slice(current * 12, (current + 1) * 12).map(cat => {
                const Icon = categoryIcons.find(([pattern]) => pattern.test(cat.name))?.[1] ?? Shapes;
                const color = `#${((cat.color ?? 0x808dff) & 0xffffff).toString(16).padStart(6, '0')}`;
                return <article key={cat.id} className="panel studio-category-card template-category-card" style={{ '--category-accent': color } as React.CSSProperties}>
                  <div className="template-category-card-header"><span className="template-category-icon"><Icon size={21} /></span>
                    <div className="page-actions">
                      <button className="btn btn-ghost btn-sm" aria-label="Voir les détails" onClick={() => setViewCategory(cat)}><Eye size={16} /></button>
                      <button className="btn btn-ghost btn-sm" aria-label="Modifier" onClick={() => { setEditCategory(cat); setShowForm(true); }}><Pencil size={16} /></button>
                      {canDelete && <button className="btn btn-ghost btn-sm" aria-label="Supprimer" onClick={() => handleDelete(cat.id)}><Trash2 size={16} /></button>}
                    </div>
                  </div>
                  <h3>{cat.name}</h3><p>{cat.questionCount ?? 0} questions</p>
                  <meter className="studio-category-meter" aria-label={`Nombre de questions : ${cat.name}`} value={cat.questionCount ?? 0} max={maxQuestions} />
                </article>;
              })}
          </div>
          {!loading && !failed && <div className="studio-table-footer"><span className="toolbar-count">{categories.length} catégories au total</span><div className="page-actions">
            <button className="btn btn-secondary btn-sm" aria-label="Page précédente" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft size={16} /></button>
            <span className="toolbar-count">{current + 1} / {pages}</span>
            <button className="btn btn-secondary btn-sm" aria-label="Page suivante" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}><ChevronRight size={16} /></button>
          </div></div>}
        </>
      ) : (
        /* Continental Tab — Interactive */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {CONTINENTS.map(c => {
            const isExpanded = expandedContinent === c.id;
            return (
              <div key={c.id} style={{ background: isLight ? '#ffffff' : '#16162a', border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, borderRadius: 12, overflow: 'hidden' }}>
                {/* Continent Header */}
                <div
                  style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', transition: 'background 0.2s' }}
                  onClick={() => { setExpandedContinent(isExpanded ? null : c.id); setExpandedCountry(null); }}
                >
                  <Globe2 size={22} style={{ color: c.color }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontWeight: 600, fontSize: 14 }}>{c.name}</div>
                    <div style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 12 }}>{c.countries.length} pays</div>
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#64748b" style={{ transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>
                    <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
                  </svg>
                </div>

                {/* Countries */}
                {isExpanded && (
                  <div style={{ borderTop: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, padding: '8px 16px 12px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                      {c.countries.map(country => {
                        const isCountryExpanded = expandedCountry === country;
                        return (
                          <div key={country} style={{
                            background: isLight ? '#f8fafc' : '#1a1a2e', borderRadius: 10, border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, overflow: 'hidden',
                          }}>
                            {/* Country Header */}
                            <div
                              style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
                              onClick={() => setExpandedCountry(isCountryExpanded ? null : country)}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#64748b"><path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z"/></svg>
                              <span style={{ flex: 1, color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 13, fontWeight: 500, textTransform: 'capitalize' }}>
                                {country.replace(/_/g, ' ')}
                              </span>
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="#475569" style={{ transform: isCountryExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>
                                <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
                              </svg>
                            </div>

                            {/* Country Categories */}
                            {isCountryExpanded && (
                              <div style={{ borderTop: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, padding: '8px 12px' }}>
                                {CONTINENTAL_CATS.map(cat => (
                                  <div key={cat} style={{
                                    padding: '6px 10px', marginBottom: 4, borderRadius: 6,
                                    background: 'rgba(6,182,212,0.06)', display: 'flex', alignItems: 'center', gap: 8,
                                  }}>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="#06b6d4"><path d="M12 2l-5.5 9h11L12 2z"/></svg>
                                    <span style={{ color: '#94a3b8', fontSize: 12, textTransform: 'capitalize' }}>{cat.replace(/_/g, ' ')}</span>
                                    <span style={{ marginLeft: 'auto', color: '#475569', fontSize: 11 }}>
                                      <svg width="10" height="10" viewBox="0 0 24 24" fill="#475569"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
                                    </span>
                                  </div>
                                ))}
                                {/* Add category button */}
                                <button
                                  className="btn btn-ghost"
                                  style={{ width: '100%', justifyContent: 'center', marginTop: 4, fontSize: 12, color: '#06b6d4' }}
                                  onClick={() => { setEditCategory({ id: '', name: '', description: '', iconCodePoint: 0, color: 0, questionCount: 0, isLocked: false }); setShowForm(true); }}
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
                                  Ajouter une catégorie
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Category Form Dialog */}
      {showForm && (
        <CategoryFormDialog
          category={editCategory}
          onClose={() => { setShowForm(false); setEditCategory(null); }}
          onSaved={() => { setShowForm(false); setEditCategory(null); loadCategories(); }}
        />
      )}
      {viewCategory && (
        <CategoryDetailDialog
          category={viewCategory}
          onClose={() => setViewCategory(null)}
        />
      )}
    </div>
  );
};

// ─── Category Form Dialog ────────────────────────────

interface CatProps {
  category: ICategory | null;
  onClose: () => void;
  onSaved: () => void;
}

const CategoryFormDialog: React.FC<CatProps> = ({ category, onClose, onSaved }) => {
  const dialogRef = useEditorDialog(onClose);
  const isEditing = !!category?.id;
  const theme = useTheme();
  const isLight = theme === 'light';
  const [mode, setMode] = useState<'standard' | 'continental'>('standard');
  const [name, setName] = useState(category?.name || '');
  const [description, setDescription] = useState(category?.description || '');
  const [continent, setContinent] = useState('');
  const [country, setCountry] = useState('');
  const [saving, setSaving] = useState(false);

  const countries = continent ? (CONTINENTS.find(c => c.id === continent)?.countries || []) : [];

  const [errors, setErrors] = useState<string[]>([]);

  const handleSave = async () => {
    const validationErrors = validateForm([
      { value: name, field: 'Nom', validator: (v) => validateRequired(v, 'Nom') },
      { value: name, field: 'Nom', validator: (v) => validateLength(v, 'name') },
    ]);
    if (mode === 'continental' && !continent) {
      validationErrors.push('Le continent est requis');
    }
    if (mode === 'continental' && !country) {
      validationErrors.push('Le pays est requis');
    }
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      const id = name.trim().toLowerCase().replace(/\s/g, '_');
      const data = { name: stripHtml(name.trim()), description: stripHtml(description.trim()), id, mode, continent, country, questionCount: 0, isLocked: false, createdAt: new Date().toISOString() };
      if (isEditing && category?.id) {
        await updateDoc(doc(db, 'categories', category.id), data);
      } else {
        await addDoc(collection(db, 'categories'), data);
      }
      onSaved();
    } catch (e) { logger.error(e); }
    setSaving(false);
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog studio-editor studio-editor-category" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="category-editor-title" onClick={e => e.stopPropagation()}>
        <div className="dialog-header">
          <span className="studio-editor-icon"><Shapes size={21} aria-hidden="true" /></span>
          <div className="studio-editor-heading"><h3 id="category-editor-title">{isEditing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</h3><p>Choisissez le mode puis renseignez les informations de la catégorie.</p></div>
          <button type="button" className="btn btn-ghost" aria-label="Fermer" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="dialog-body">
          {errors.length > 0 && (
            <div className="studio-editor-errors" role="alert">
              {errors.map((err, i) => (
                <div key={i}>
                  {err}
                </div>
              ))}
            </div>
          )}
          {/* Mode selection */}
          <div className="form-group">
            <p className="form-label">Mode</p>
            <div className="studio-editor-choices">
              <button className="btn" aria-pressed={mode === 'standard'} onClick={() => setMode('standard')} style={{
                flex: 1, background: mode === 'standard' ? 'rgba(65,105,225,0.15)' : (isLight ? '#f1f5f9' : '#14142a'),
                border: `1px solid ${mode === 'standard' ? '#4169e1' : (isLight ? '#e2e8f0' : '#1e293b')}`,
                color: mode === 'standard' ? '#4169e1' : '#94a3b8',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
                Standard
              </button>
              <button className="btn" aria-pressed={mode === 'continental'} onClick={() => setMode('continental')} style={{
                flex: 1, background: mode === 'continental' ? 'rgba(6,182,212,0.15)' : (isLight ? '#f1f5f9' : '#14142a'),
                border: `1px solid ${mode === 'continental' ? '#06b6d4' : (isLight ? '#e2e8f0' : '#1e293b')}`,
                color: mode === 'continental' ? '#06b6d4' : '#94a3b8',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/></svg>
                Continental
              </button>
            </div>
          </div>

          {/* Continental sub-selections */}
          {mode === 'continental' && (
            <div style={{ background: isLight ? 'rgba(6,182,212,0.08)' : 'rgba(6,182,212,0.05)', padding: 16, borderRadius: 12, border: '1px solid rgba(6,182,212,0.2)', marginBottom: 16 }}>
              <div className="studio-editor-field-row">
                <div style={{ flex: 1 }}>
                  <label className="form-label" style={{ color: '#06b6d4' }} htmlFor="category-continent">Continent</label>
                  <select id="category-continent" className="form-select" value={continent} onChange={e => { setContinent(e.target.value); setCountry(''); }}>
                    <option value="">Choisir</option>
                    {CONTINENTS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label className="form-label" style={{ color: '#06b6d4' }} htmlFor="category-country">Pays</label>
                  <select id="category-country" className="form-select" value={country} onChange={e => setCountry(e.target.value)} disabled={!continent}>
                    <option value="">Choisir</option>
                    {countries.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Name */}
          <div className="form-group">
            <label className="form-label" htmlFor="category-name">Nom</label>
            <input id="category-name" className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Sciences, Histoire..." />
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label" htmlFor="category-description">Description</label>
            <textarea id="category-description" className="form-textarea" value={description} onChange={e => setDescription(e.target.value)} placeholder="Description optionnelle" rows={2} />
          </div>
        </div>

        <div className="dialog-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || !name.trim()}>
            {saving ? '...' : isEditing ? 'Enregistrer' : 'Créer'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Category Detail Dialog ──────────────────────────

const CategoryDetailDialog: React.FC<{ category: ICategory; onClose: () => void }> = ({ category, onClose }) => {
  const theme = useTheme();
  const isLight = theme === 'light';
  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div className="dialog-header">
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 18, fontWeight: 700 }}>Détails de la catégorie</h3>
          <button className="btn btn-ghost" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#64748b"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          </button>
        </div>
        <div className="dialog-body">
          {/* Icon + Name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: `#${(category.color || 0x8b5cf6).toString(16).padStart(6, '0')}18`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: `#${(category.color || 0x8b5cf6).toString(16).padStart(6, '0')}`,
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l-5.5 9h11L12 2zm0 3.84L13.93 9h-3.87L12 5.84zM17.5 13c-2.49 0-4.5 2.01-4.5 4.5s2.01 4.5 4.5 4.5 4.5-2.01 4.5-4.5-2.01-4.5-4.5-4.5z"/></svg>
            </div>
            <div>
              <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 20, fontWeight: 700, marginBottom: 2 }}>{category.name}</h3>
              <span style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 12 }}>{category.id}</span>
            </div>
          </div>

          {/* Info grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div>
              <div style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 11, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>Questions</div>
              <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 18, fontWeight: 700 }}>{category.questionCount || 0}</div>
            </div>
            <div>
              <div style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 11, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>Statut</div>
              <span className={`tag ${category.isLocked ? 'tag-red' : 'tag-green'}`}>
                {category.isLocked ? 'Verrouillée' : 'Active'}
              </span>
            </div>
          </div>

          {/* Description */}
          {category.description && (
            <div>
              <div style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 11, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Description</div>
              <div style={{
                color: isLight ? '#475569' : '#94a3b8', fontSize: 13, lineHeight: 1.6,
                background: isLight ? '#f1f5f9' : '#14142a', borderRadius: 10, padding: 14,
                border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`,
              }}>
                {category.description}
              </div>
            </div>
          )}
        </div>

        <div className="dialog-footer">
          <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
};
