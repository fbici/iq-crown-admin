import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { logger } from '../../utils/logger';
import { collection, getDocs, deleteDoc, doc, addDoc, getDoc as getDocFn, query, where, limit, startAfter, getCountFromServer, QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { IQuestion } from '../../interfaces';
import { QuestionFormDialog, QuestionDetailDialog } from './create';
import { CONTINENTS, STANDARD_CATS, CONTINENTAL_CATS } from '../../config/continentalData';
import { auth } from '../../config/firebase';
import { useCanDelete } from '../../context/AdminContext';

export const QuestionList: React.FC = () => {
const canDelete = useCanDelete();
const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [continentFilter, setContinentFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editQuestion, setEditQuestion] = useState<IQuestion | null>(null);
  const [viewQuestion, setViewQuestion] = useState<IQuestion | null>(null);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);

  // ── Pagination serveur (le défaut: 50 docs/page au lieu des ~11 700) ──
  const PAGE_SIZE = 50;
  const [currentPageData, setCurrentPageData] = useState<IQuestion[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  // Recherche: chargement complet unique en arrière-plan (filtre client),
  // uniquement quand l'utilisateur cherche — le navigateur reste léger.
  const [searchCache, setSearchCache] = useState<IQuestion[] | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const isSearchMode = search.trim().length > 0;

  // Les filtres serveur sont une query par combinaison: on identifie la
  // combinaison par une clé pour invalider les caches de pages.
  const filtersKey = `${modeFilter}|${difficultyFilter}|${continentFilter}|${countryFilter}|${categoryFilter}`;
  useEffect(() => setSelected([]), [filtersKey, search, page]);
  const cacheRef = useRef<{ key: string; pages: Record<number, IQuestion[]> }>({ key: '', pages: {} });
  const startsRef = useRef<{ key: string; starts: Record<number, QueryDocumentSnapshot<DocumentData> | undefined> }>({ key: '', starts: { 0: undefined } });

  const isContinental = modeFilter === 'continental';

  const buildFilterQuery = () => {
    const clauses: any[] = [];
    if (difficultyFilter !== 'all') clauses.push(where('difficulty', '==', parseInt(difficultyFilter, 10)));
    if (modeFilter === 'standard') clauses.push(where('continentId', '==', null));
    if (modeFilter === 'continental') {
      if (countryFilter) clauses.push(where('countryId', '==', countryFilter));
      else if (continentFilter) clauses.push(where('continentId', '==', continentFilter));
      else clauses.push(where('continentId', 'in', CONTINENTS.map(c => c.id)));
    }
    if (categoryFilter) {
      if (isContinental && countryFilter) {
        clauses.push(where('category', 'in', [`${countryFilter}_${categoryFilter}`, categoryFilter]));
      } else {
        clauses.push(where('category', '==', categoryFilter));
      }
    }
    return query(collection(db, 'questions'), ...clauses);
  };

  const fetchPage = async (p: number) => {
    // Invalidation automatique si les filtres ont changé.
    if (cacheRef.current.key !== filtersKey) {
      cacheRef.current = { key: filtersKey, pages: {} };
      startsRef.current = { key: filtersKey, starts: { 0: undefined } };
    }
    const cached = cacheRef.current.pages[p];
    if (cached) { setCurrentPageData(cached); setPage(p); return; }
    setLoading(true);
    try {
      const start = startsRef.current.starts[p];
      const base = buildFilterQuery();
      const q = start ? query(base, startAfter(start), limit(PAGE_SIZE)) : query(base, limit(PAGE_SIZE));
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as IQuestion));
      cacheRef.current.pages[p] = data;
      if (snap.docs.length > 0) {
        startsRef.current.starts[p + 1] = snap.docs[snap.docs.length - 1];
      }
      setCurrentPageData(data);
      setPage(p);
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const recount = async () => {
    try {
      const snap = await getCountFromServer(buildFilterQuery());
      setTotalCount(snap.data().count);
    } catch (e) { logger.error(e); }
  };

  const refreshCurrent = async () => {
    if (isSearchMode) {
      setSearchCache(null); // l'effect de recherche re-télécharge
      return;
    }
    if (cacheRef.current.key === filtersKey) {
      delete cacheRef.current.pages[page];
    }
    await fetchPage(page);
    recount();
  };

  // Params URL (?category=...&search=...) pour les liens depuis le dashboard.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlCategory = params.get('category');
    const urlSearch = params.get('search');
    if (urlCategory) setCategoryFilter(urlCategory);
    if (urlSearch) setSearch(urlSearch);
  }, []);

  // Recherche globale: chargement complet unique (comportement historique
  // de la page), puis filtrage/pagination côté client.
  useEffect(() => {
    if (!isSearchMode) return;
    if (searchCache) { setPage(0); return; }
    let cancelled = false;
    (async () => {
      setSearchLoading(true);
      try {
        const all: IQuestion[] = [];
        let cursor: QueryDocumentSnapshot<DocumentData> | undefined;
        for (;;) {
          let q = query(collection(db, 'questions'), limit(1000));
          if (cursor) q = query(q, startAfter(cursor));
          const snap = await getDocs(q);
          all.push(...snap.docs.map(d => ({ id: d.id, ...d.data() } as IQuestion)));
          if (snap.docs.length < 1000) break;
          cursor = snap.docs[snap.docs.length - 1];
        }
        if (!cancelled) setSearchCache(all);
      } catch (e) { logger.error(e); }
      if (!cancelled) setSearchLoading(false);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSearchMode, searchCache]);

  // Navigation serveur: (re)chargement de la page 0 + comptage à chaque
  // changement de filtre. En mode recherche, le filtrage est client.
  useEffect(() => {
    if (isSearchMode) { setPage(0); return; }
    fetchPage(0);
    recount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, isSearchMode]);

  // Filtrage client — uniquement en mode recherche (cache déjà chargé).
  // Hors recherche, les filtres sont appliqués côté Firestore.
  const clientFiltered = useMemo(() => {
    if (!searchCache) return [];
    return searchCache.filter(q => {
      const s = search.trim().toLowerCase();
      if (s && !(q.text?.toLowerCase().includes(s) ||
          q.category?.toLowerCase().includes(s) ||
          q.options?.some(o => o?.toLowerCase().includes(s)))) return false;
      if (modeFilter === 'continental' && !q.continentId && !q.countryId) return false;
      if (modeFilter === 'standard' && (!!q.continentId || !!q.countryId)) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== parseInt(difficultyFilter)) return false;
      if (continentFilter) {
        const countriesInContinent = CONTINENTS.find(c => c.id === continentFilter)?.countries || [];
        const qCountry = (q.countryId || '').toLowerCase();
        const qContinent = (q.continentId || '').toLowerCase();
        const countryMatch = countriesInContinent.some(c => c.toLowerCase() === qCountry);
        if (qContinent !== continentFilter.toLowerCase() && !countryMatch) return false;
      }
      if (countryFilter && (q.countryId || '').toLowerCase() !== countryFilter.toLowerCase()) return false;
      if (categoryFilter) {
        if (isContinental) {
          const expectedCat = countryFilter ? `${countryFilter}_${categoryFilter}` : categoryFilter;
          const qCat = (q.category || '').toLowerCase();
          if (qCat !== expectedCat.toLowerCase() && qCat !== categoryFilter.toLowerCase()) return false;
        } else if (q.category !== categoryFilter) return false;
      }
      return true;
    });
  }, [searchCache, search, modeFilter, difficultyFilter, continentFilter, countryFilter, categoryFilter, isContinental]);

  const paged = isSearchMode ? clientFiltered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) : currentPageData;
  const resultCount = isSearchMode ? clientFiltered.length : totalCount;
  const totalPages = Math.max(1, Math.ceil(resultCount / PAGE_SIZE));

  // Reset sub-filters when mode changes
  const handleModeChange = (mode: string) => {
    setModeFilter(mode);
    setContinentFilter('');
    setCountryFilter('');
    setCategoryFilter('');
    setPage(0);
  };

  const handleContinentChange = (c: string) => {
    setContinentFilter(c);
    setCountryFilter('');
    setCategoryFilter('');
    setPage(0);
  };

  const handleCountryChange = (c: string) => {
    setCountryFilter(c);
    setCategoryFilter('');
    setPage(0);
  };

  const diffLabel = (d: number) => d === 1 ? 'Facile' : d === 2 ? 'Moyen' : d === 3 ? 'Difficile' : '—';
  const diffColor = (d: number) => d === 1 ? 'green' : d === 2 ? 'gold' : 'red';

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette question ?')) return;
    try {
      const qDoc = await getDocFn(doc(db, 'questions', id));
      const qData = qDoc.exists() ? qDoc.data() : null;
      await deleteDoc(doc(db, 'questions', id));
      await addDoc(collection(db, 'audit_logs'), {
        admin: auth.currentUser?.email || 'unknown',
        action: 'delete',
        entity: 'question',
        entityId: id,
        oldValue: qData,
        timestamp: new Date().toISOString(),
      });
    } catch (e) { logger.error(e); }
    refreshCurrent();
  };

  const countriesForContinent = continentFilter
    ? (CONTINENTS.find(c => c.id === continentFilter)?.countries || [])
    : [];

  const chosen = paged.filter(question => selected.includes(question.id));
  const allSelected = paged.length > 0 && chosen.length === paged.length;
  const exportSelected = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(chosen, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'iq-crown-questions.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Questions</h2>
          <p className="page-subtitle">
            {isSearchMode
              ? `${resultCount} résultat${resultCount > 1 ? 's' : ''} pour « ${search} »`
              : `${totalCount} questions${paged.length < totalCount ? ` — page ${page + 1}` : ''}`}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/questions/import-export')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
            Import / Export
          </button>
          <button className="btn btn-primary" onClick={() => { setEditQuestion(null); setShowForm(true); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
            Nouvelle question
          </button>
        </div>
      </div>

      {/* Row 1: Search + Mode + Difficulty + Actions */}
      <div className="toolbar studio-filterbar">
        <div style={{ position: 'relative', width: 250 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#475569" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', zIndex: 1 }}>
            <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
          </svg>
          <input
            className="form-input"
            placeholder="Rechercher une question..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
            style={{ paddingLeft: 36, width: 250 }}
          />
        </div>

        <select className="form-select" style={{ width: 170 }} value={modeFilter} onChange={e => handleModeChange(e.target.value)}>
          <option value="all">Tous les modes</option>
          <option value="standard">Quiz / Millionnaire / Défi</option>
          <option value="continental">Continental</option>
        </select>

        <select className="form-select" style={{ width: 140 }} value={difficultyFilter} onChange={e => { setDifficultyFilter(e.target.value); setPage(0); }}>
          <option value="all">Difficulté</option>
          <option value="1">Facile</option>
          <option value="2">Moyen</option>
          <option value="3">Difficile</option>
        </select>

        {isContinental ? (
          <>
            {/* Continent */}
            <select className="form-select" style={{ width: 180 }} value={continentFilter} onChange={e => handleContinentChange(e.target.value)}>
              <option value="">Tous les continents</option>
              {CONTINENTS.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
            </select>

            {/* Country (only if continent selected) */}
            {continentFilter && (
              <select className="form-select" style={{ width: 170 }} value={countryFilter} onChange={e => handleCountryChange(e.target.value)}>
                <option value="">Tous les pays</option>
                {countriesForContinent.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
              </select>
            )}

            {/* Category (only if country selected) */}
            {countryFilter && (
              <select className="form-select" style={{ width: 170 }} value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(0); }}>
                <option value="">Toutes les catégories</option>
                {CONTINENTAL_CATS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
              </select>
            )}
          </>
        ) : (
          /* Standard category filter */
          <select className="form-select" style={{ width: 200 }} value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(0); }}>
            <option value="">Toutes les catégories</option>
            {STANDARD_CATS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
          </select>
        )}

        {(continentFilter || countryFilter || categoryFilter) && (
          <span className="toolbar-count">
            {resultCount} résultats avec filtres actifs
          </span>
        )}
                  <button className="btn btn-secondary" onClick={() => { setSearch(''); setModeFilter('all'); setDifficultyFilter('all'); setContinentFilter(''); setCountryFilter(''); setCategoryFilter(''); setPage(0); }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          Effacer
        </button>
      </div>

      {/* Table */}
      <div className="panel studio-table" tabIndex={0} aria-label="Tableau des questions">
        <table className="data-table">
          <thead>
            <tr>
              <th className="studio-select-cell"><input type="checkbox" aria-label="Sélectionner toutes les questions de cette page" checked={allSelected} disabled={loading || !paged.length} onChange={() => setSelected(allSelected ? [] : paged.map(question => question.id))} /></th>
              <th className="studio-question-text">Question</th>
              <th>Catégorie</th>
              <th>Difficulté</th>
              <th>Temps</th>
              <th>Mode</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Chargement...</td></tr>
            ) : isSearchMode && searchLoading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Recherche en cours — indexation de {''}la base...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={7}>
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"/></svg>
                  </div>
                  <div className="empty-state-title">Aucune question ne correspond</div>
                  <div className="empty-state-hint">Modifiez la recherche ou les filtres (mode, difficulté, catégorie) pour élargir les résultats.</div>
                </div>
              </td></tr>
            ) : paged.map(q => (
              <tr key={q.id} className={selected.includes(q.id) ? 'studio-row-selected' : undefined}>
                <td className="studio-select-cell"><input type="checkbox" aria-label={`Sélectionner : ${q.text}`} checked={selected.includes(q.id)} onChange={event => setSelected(ids => event.target.checked ? [...ids, q.id] : ids.filter(id => id !== q.id))} /></td>
                <td className="row-primary studio-question-text">
                  {q.text}
                </td>
                <td>
                  <span className="tag tag-blue">{(q.category || '—').replace(/_/g, ' ')}</span>
                  {q.countryId && <span className="tag tag-cyan" style={{ marginLeft: 4 }}>{q.countryId.replace(/_/g, ' ')}</span>}
                </td>
                <td><span className={`tag tag-${diffColor(q.difficulty)}`}>{diffLabel(q.difficulty)}</span></td>
                <td>{q.timeLimitSeconds || 30}s</td>
                <td>{q.continentId ? <span className="tag tag-violet">Continental</span> : <span className="tag tag-cyan">Quiz</span>}</td>
                <td>
                  <div className="row-actions" style={{ display: 'flex', gap: 2 }}>
                    <button className="btn btn-ghost btn-sm" style={{ color: '#3b82f6' }} title="Voir" onClick={() => setViewQuestion(q)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
                    </button>
                    <button className="btn btn-ghost btn-sm" title="Modifier" onClick={() => { setEditQuestion(q); setShowForm(true); }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                    </button>
                    {canDelete && (
                      <button className="btn btn-ghost btn-sm" style={{ color: '#ef4444' }} title="Supprimer" onClick={() => handleDelete(q.id)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {chosen.length > 0 && <div className="studio-selection" role="group" aria-label="Sélection de questions">
        <span>{chosen.length} sélectionnée{chosen.length > 1 ? 's' : ''}</span>
        <button className="btn btn-secondary btn-sm" onClick={exportSelected}>Exporter la sélection</button>
        <button className="btn btn-ghost btn-sm" onClick={() => setSelected([])}>Désélectionner</button>
      </div>}
      {/* Pagination */}
      <div className="studio-table-footer">
        <span className="toolbar-count">{resultCount} résultats</span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button className="btn btn-secondary btn-sm" aria-label="Page précédente" disabled={page === 0 || loading} onClick={() => fetchPage(page - 1)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
          </button>
          <span className="toolbar-count" style={{ padding: '0 8px' }}>Page {page + 1} / {totalPages}</span>
          <button className="btn btn-secondary btn-sm" aria-label="Page suivante" disabled={page >= totalPages - 1 || loading || paged.length === 0} onClick={() => fetchPage(page + 1)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
          </button>
        </div>
      </div>

      {/* Dialogs */}
      {showForm && (
        <QuestionFormDialog
          question={editQuestion}
          onClose={() => { setShowForm(false); setEditQuestion(null); }}
          onSaved={() => { setShowForm(false); setEditQuestion(null); refreshCurrent(); }}
        />
      )}
      {viewQuestion && (
        <QuestionDetailDialog
          question={viewQuestion}
          onClose={() => setViewQuestion(null)}
          onEdit={() => { setEditQuestion(viewQuestion); setViewQuestion(null); setShowForm(true); }}
        />
      )}
    </div>
  );
};
