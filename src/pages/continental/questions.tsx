import { CountryFlag } from '../../components/CountryFlag';
import { Pencil, Trash2 } from 'lucide-react';
import { HelpCircle } from 'lucide-react';
import React, { useEffect, useState, useMemo } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CONTINENTS, CONTINENTAL_CATS, getCountryName } from '../../config/continentalData';
import { IQuestion } from '../../interfaces';
import { useNavigate } from 'react-router-dom';
import { glass } from '../../styles/glass';

export const ContinentalQuestionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<IQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [continentFilter, setContinentFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(50);

  useEffect(() => { loadQuestions(); }, []);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'questions'));
      setQuestions(snap.docs.map(d => ({ id: d.id, ...d.data() } as IQuestion)).filter(q => q.continentId || q.countryId));
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const countriesForContinent = continentFilter
    ? CONTINENTS.find(c => c.id === continentFilter)?.countries || []
    : [];

  const filtered = useMemo(() => {
    return questions.filter(q => {
      if (search) {
        const s = search.toLowerCase();
        if (!q.text?.toLowerCase().includes(s) && !q.category?.toLowerCase().includes(s) && !q.countryId?.toLowerCase().includes(s)) return false;
      }
      if (continentFilter) {
        const qCountry = (q.countryId || '').toLowerCase();
        const qContinent = (q.continentId || '').toLowerCase();
        const countryMatch = countriesForContinent.some(c => c.toLowerCase() === qCountry);
        if (qContinent !== continentFilter.toLowerCase() && !countryMatch) return false;
      }
      if (countryFilter) {
        if ((q.countryId || '').toLowerCase() !== countryFilter.toLowerCase()) return false;
      }
      if (categoryFilter) {
        const expectedCat = countryFilter ? `${countryFilter}_${categoryFilter}` : categoryFilter;
        const qCat = (q.category || '').toLowerCase();
        if (qCat !== expectedCat.toLowerCase() && qCat !== categoryFilter.toLowerCase()) return false;
      }
      if (difficultyFilter !== 'all' && q.difficulty !== parseInt(difficultyFilter)) return false;
      return true;
    });
  }, [questions, search, continentFilter, countryFilter, categoryFilter, difficultyFilter, countriesForContinent]);

  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const diffLabel = (d: number) => d === 1 ? 'Facile' : d === 2 ? 'Moyen' : d === 3 ? 'Difficile' : '—';
  const diffColor = (d: number) => d === 1 ? 'green' : d === 2 ? 'gold' : 'red';

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette question ?')) return;
    await deleteDoc(doc(db, 'questions', id));
    loadQuestions();
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 className="page-title studio-subpage-title"><HelpCircle className="template-section-icon" size={24} aria-hidden="true" /> Questions Continental
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{filtered.length} questions / {questions.length} total</p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 250 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#475569" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}>
            <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
          </svg>
          <input className="form-input" placeholder="Rechercher..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} style={{ paddingLeft: 36, width: 250 }} />
        </div>
        <select className="form-select" style={{ width: 180 }} value={continentFilter} onChange={e => { setContinentFilter(e.target.value); setCountryFilter(''); setCategoryFilter(''); setPage(0); }}>
          <option value="">Tous les continents</option>
          {CONTINENTS.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
        </select>
        {continentFilter && (
          <select className="form-select" style={{ width: 170 }} value={countryFilter} onChange={e => { setCountryFilter(e.target.value); setCategoryFilter(''); setPage(0); }}>
            <option value="">Tous les pays</option>
            {countriesForContinent.map(c => <option key={c} value={c}>{getCountryName(c)}</option>)}
          </select>
        )}
        {countryFilter && (
          <select className="form-select" style={{ width: 170 }} value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(0); }}>
            <option value="">Toutes les catégories</option>
            {CONTINENTAL_CATS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
          </select>
        )}
        <select className="form-select" style={{ width: 140 }} value={difficultyFilter} onChange={e => { setDifficultyFilter(e.target.value); setPage(0); }}>
          <option value="all">Difficulté</option>
          <option value="1">Facile</option>
          <option value="2">Moyen</option>
          <option value="3">Difficile</option>
        </select>
        <div style={{ flex: 1 }} />
        <button className="btn btn-secondary" onClick={() => { setSearch(''); setContinentFilter(''); setCountryFilter(''); setCategoryFilter(''); setDifficultyFilter('all'); setPage(0); }}>Effacer</button>
      </div>

      {/* Active filters */}
      {(continentFilter || countryFilter || categoryFilter) && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
          {continentFilter && <span className="tag tag-blue">{CONTINENTS.find(c => c.id === continentFilter)?.emoji} {CONTINENTS.find(c => c.id === continentFilter)?.name}</span>}
          {countryFilter && <span className="tag tag-cyan"><CountryFlag countryId={countryFilter} /> {getCountryName(countryFilter)}</span>}
          {categoryFilter && <span className="tag tag-violet">{categoryFilter}</span>}
          <span style={{ color: 'var(--text-muted)', fontSize: 12, display: 'flex', alignItems: 'center' }}>{filtered.length} résultats</span>
        </div>
      )}

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', ...glass.slideIn(0.1) }}>
        <table className="data-table studio-secondary-table">
          <thead>
            <tr>
              <th style={{ minWidth: 250 }}>Question</th>
              <th>Pays</th>
              <th>Catégorie</th>
              <th>Difficulté</th>
              <th>Temps</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucune question</td></tr>
            ) : paged.map(q => (
              <tr key={q.id}>
                <td className="row-primary" style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{q.text}</td>
                <td>
                  <span className="tag tag-cyan">{q.countryId && <CountryFlag countryId={q.countryId} />} {(q.countryId || '').replace(/_/g, ' ')}</span>
                </td>
                <td><span className="tag tag-blue">{(q.category || '').replace(/_/g, ' ')}</span></td>
                <td><span className={`tag tag-${diffColor(q.difficulty)}`}>{diffLabel(q.difficulty)}</span></td>
                <td>{q.timeLimitSeconds || 30}s</td>
                <td>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button type="button" aria-label="Modifier" className="btn btn-ghost studio-icon-action" style={{ padding: '6px', color: '#ffd700' }} onClick={() => navigate(`/questions?search=${encodeURIComponent(q.text || '')}`)}>
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button type="button" aria-label="Supprimer" className="btn btn-ghost studio-icon-action studio-icon-action-danger" style={{ padding: '6px', color: '#ef4444' }} onClick={() => handleDelete(q.id)}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, color: 'var(--text-muted)', fontSize: 13 }}>
          <span>{filtered.length} résultats</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="btn btn-secondary" disabled={page === 0} onClick={() => setPage(p => p - 1)} style={{ padding: '6px 10px' }}>←</button>
            <span style={{ padding: '0 8px' }}>{page + 1} / {totalPages}</span>
            <button className="btn btn-secondary" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} style={{ padding: '6px 10px' }}>→</button>
          </div>
        </div>
      )}
    </div>
  );
};
