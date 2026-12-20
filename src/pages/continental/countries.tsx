import { Eye, Map } from 'lucide-react';
import React, { useEffect, useState, useMemo } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CONTINENTS, getCountryName } from '../../config/continentalData';
import { useNavigate } from 'react-router-dom';
import { CountryFlag } from '../../components/CountryFlag';
import { glass } from '../../styles/glass';

interface CountryRow {
  id: string;
  name: string;
  countryCode?: string;
  continentId: string;
  continentName: string;
  categoryCount: number;
  questionCount: number;
  avgDifficulty: number;
  enabled: boolean;
  createdAt: string;
}

export const CountriesPage: React.FC = () => {
  const navigate = useNavigate();
  const [countries, setCountries] = useState<CountryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const [continentFilter, setContinentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<keyof CountryRow>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const qSnap = await getDocs(collection(db, 'questions'));
      const questions = qSnap.docs.map(d => d.data());

      const countryMap: Record<string, { questions: number; difficulties: number[]; continentId: string }> = {};
      questions.forEach(q => {
        if (q.countryId) {
          if (!countryMap[q.countryId]) countryMap[q.countryId] = { questions: 0, difficulties: [], continentId: q.continentId || 'unknown' };
          countryMap[q.countryId].questions++;
          if (q.difficulty) countryMap[q.countryId].difficulties.push(q.difficulty);
        }
      });

      // Get Firestore country docs if they exist
      const countryDocsSnap = await getDocs(collection(db, 'countries'));
      const countryDocs: Record<string, any> = {};
      countryDocsSnap.docs.forEach(d => { countryDocs[d.id] = d.data(); });

      const rows: CountryRow[] = [...new Set([...Object.keys(countryMap), ...Object.keys(countryDocs)])].map(id => {
        const data = countryMap[id] || { questions: 0, difficulties: [], continentId: 'unknown' };
        const doc = countryDocs[id];
        const continentId = doc?.continentId || data.continentId;
        const continent = CONTINENTS.find(c => c.id === continentId);
        return {
          id,
          name: doc?.name || getCountryName(id),
          countryCode: doc?.countryCode || doc?.iso2,
          continentId,
          continentName: continent?.name || continentId,
          categoryCount: doc?.categoryIds?.length || 0,
          questionCount: data.questions,
          avgDifficulty: data.difficulties.length > 0 ? data.difficulties.reduce((a: number, b: number) => a + b, 0) / data.difficulties.length : 0,
          enabled: doc?.enabled ?? true,
          createdAt: doc?.createdAt || '',
        };
      });

      setCountries(rows);
    } catch (e) { setLoadError(true); logger.error(e); }
    setLoading(false);
  };

  const filtered = useMemo(() => {
    return countries.filter(c => {
      if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.id.toLowerCase().includes(search.toLowerCase())) return false;
      if (continentFilter && c.continentId !== continentFilter) return false;
      if (statusFilter === 'active' && !c.enabled) return false;
      if (statusFilter === 'inactive' && c.enabled) return false;
      return true;
    }).sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      if (typeof aVal === 'number' && typeof bVal === 'number') return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      return 0;
    });
  }, [countries, search, continentFilter, statusFilter, sortField, sortDir]);

  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const handleSort = (field: keyof CountryRow) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const diffLabel = (d: number) => d < 1.5 ? 'Facile' : d < 2.5 ? 'Moyen' : 'Difficile';
  const diffColor = (d: number) => d < 1.5 ? '#10b981' : d < 2.5 ? '#ffd700' : '#ef4444';

  const SortIcon: React.FC<{ field: keyof CountryRow }> = ({ field }) => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill={sortField === field ? '#4169e1' : '#475569'} style={{ marginLeft: 4 }}>
      <path d={sortField === field && sortDir === 'desc' ? 'M7 10l5 5 5-5z' : 'M7 14l5-5 5 5z'} />
    </svg>
  );

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      {loadError && <p role="alert" className="studio-editor-errors">Impossible de charger les pays. <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>Réessayer</button></p>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 className="page-title studio-subpage-title"><Map className="template-section-icon" size={24} aria-hidden="true" /> Pays
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{filtered.length} pays • {countries.length} total</p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 250 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#475569" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}>
            <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
          </svg>
          <input className="form-input" placeholder="Rechercher un pays..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} style={{ paddingLeft: 36, width: 250 }} />
        </div>
        <select className="form-select" style={{ width: 170 }} value={continentFilter} onChange={e => { setContinentFilter(e.target.value); setPage(0); }}>
          <option value="">Tous les continents</option>
          {CONTINENTS.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
        </select>
        <select className="form-select" style={{ width: 140 }} value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(0); }}>
          <option value="all">Tous</option>
          <option value="active">Actifs</option>
          <option value="inactive">Inactifs</option>
        </select>
        <div style={{ flex: 1 }} />
        <select className="form-select" style={{ width: 100 }} value={pageSize} onChange={e => { setPageSize(parseInt(e.target.value)); setPage(0); }}>
          <option value={25}>25</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
          <option value={200}>200</option>
        </select>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', ...glass.slideIn(0.1) }}>
        <table className="data-table studio-secondary-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>Pays <SortIcon field="name" /></th>
              <th onClick={() => handleSort('continentName')} style={{ cursor: 'pointer' }}>Continent <SortIcon field="continentName" /></th>
              <th onClick={() => handleSort('categoryCount')} style={{ cursor: 'pointer' }}>Catégories <SortIcon field="categoryCount" /></th>
              <th onClick={() => handleSort('questionCount')} style={{ cursor: 'pointer' }}>Questions <SortIcon field="questionCount" /></th>
              <th onClick={() => handleSort('avgDifficulty')} style={{ cursor: 'pointer' }}>Difficulté <SortIcon field="avgDifficulty" /></th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucun pays</td></tr>
            ) : paged.map(c => (
              <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/continental/countries/${c.id}`)}>
                <td className="row-primary">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CountryFlag countryId={c.id} code={c.countryCode} />
                    <div>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{c.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{c.id}</div>
                    </div>
                  </div>
                </td>
                <td><span className="tag tag-blue">{c.continentName}</span></td>
                <td>{c.categoryCount}</td>
                <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.questionCount}</td>
                <td>
                  <span style={{ color: diffColor(c.avgDifficulty), fontSize: 12, fontWeight: 600 }}>
                    {diffLabel(c.avgDifficulty)} ({c.avgDifficulty.toFixed(1)})
                  </span>
                </td>
                <td><span className={`tag ${c.enabled ? 'tag-green' : 'tag-red'}`}>{c.enabled ? 'Actif' : 'Inactif'}</span></td>
                <td>
                  <button type="button" aria-label={`Voir le pays : ${c.name}`} className="btn btn-ghost" style={{ padding: '6px', color: '#3b82f6' }} onClick={e => { e.stopPropagation(); navigate(`/continental/countries/${c.id}`); }}>
                    <Eye size={15} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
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
