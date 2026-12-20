import { Pencil, Trash2 } from 'lucide-react';
import { CountryFlag } from '../../components/CountryFlag';
import { MapPin } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, getDocs, doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CONTINENTS, getCountryName, CONTINENTAL_CATS } from '../../config/continentalData';
import { glass } from '../../styles/glass';

export const CountryDetailPage: React.FC = () => {
  const { countryId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [stats, setStats] = useState({ questions: 0, avgDifficulty: 0, categories: 0, players: 0, games: 0, avgTime: 0, avgAccuracy: 0, xp: 0, coins: 0 });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', continentId: '', description: '', capital: '', population: '', enabled: true });

  useEffect(() => { if (countryId) loadCountry(countryId); }, [countryId]);

  const loadCountry = async (id: string) => {
    setLoading(true);
    try {
      // Load country doc
      const countryDoc = await getDoc(doc(db, 'countries', id)).catch(() => null);
      const countryData = countryDoc?.exists() ? countryDoc.data() : null;

      // Load questions for this country
      const qSnap = await getDocs(collection(db, 'questions')).catch(() => ({ docs: [] }));
      const questions = qSnap.docs.map(d => d.data()).filter(q => q.countryId === id);
      const difficulties = questions.map(q => q.difficulty || 1);
      const avgDiff = difficulties.length > 0 ? difficulties.reduce((a: number, b: number) => a + b, 0) / difficulties.length : 0;

      // Unique categories
      const cats = new Set(questions.map(q => q.category).filter(Boolean));

      // Determine continent from questions if not in doc
      const continentId = countryData?.continentId || questions[0]?.continentId || 'unknown';
      const continent = CONTINENTS.find(c => c.id === continentId);

      setData({
        id: id,
        name: countryData?.name || getCountryName(id),
        countryCode: countryData?.countryCode || countryData?.iso2,
        continentId,
        continentName: continent?.name || continentId,
        description: countryData?.description || '',
        capital: countryData?.capital || '',
        population: countryData?.population || '',
        enabled: countryData?.enabled ?? true,
        categoryIds: countryData?.categoryIds || [],
      });

      setForm({
        name: countryData?.name || getCountryName(id),
        continentId,
        description: countryData?.description || '',
        capital: countryData?.capital || '',
        population: countryData?.population || '',
        enabled: countryData?.enabled ?? true,
      });

      setStats({
        questions: questions.length,
        avgDifficulty: avgDiff,
        categories: cats.size,
        players: 0,
        games: 0,
        avgTime: 0,
        avgAccuracy: 0,
        xp: 0,
        coins: 0,
      });
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!countryId) return;
    await updateDoc(doc(db, 'countries', countryId), {
      name: form.name, continentId: form.continentId, description: form.description,
      capital: form.capital, population: form.population, enabled: form.enabled,
      updatedAt: new Date().toISOString(),
    });
    setEditing(false);
    loadCountry(countryId);
  };

  const handleToggle = async () => {
    if (!countryId) return;
    await updateDoc(doc(db, 'countries', countryId), { enabled: !form.enabled });
    setForm(f => ({ ...f, enabled: !f.enabled }));
    setData((d: any) => ({ ...d, enabled: !d.enabled }));
  };

  const handleDelete = async () => {
    if (!countryId || !confirm('Supprimer ce pays ?')) return;
    await deleteDoc(doc(db, 'countries', countryId));
    navigate('/continental/countries');
  };

  const handleDuplicate = async () => {
    if (!countryId || !data) return;
    const newId = `${countryId}_copy`;
    const { addDoc } = await import('firebase/firestore');
    await addDoc(collection(db, 'countries'), {
      ...data, id: newId, name: `${data.name} (copie)`,
      createdAt: new Date().toISOString(),
    });
    navigate(`/continental/countries/${newId}`);
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chargement...</div>;
  if (!data) return <div style={{ textAlign: 'center', padding: 40, color: '#ef4444' }}>Pays non trouvé</div>;

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-secondary" onClick={() => navigate('/continental/countries')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
          Retour
        </button>
        <CountryFlag countryId={data.id} code={data.countryCode} />
        <div style={{ flex: 1 }}>
          <h2 className="page-title studio-subpage-title"><MapPin className="template-section-icon" size={24} aria-hidden="true" /> {data.name}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{data.continentName} • {data.id}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => setEditing(!editing)}>
            {editing ? 'Annuler' : <><Pencil size={15} aria-hidden="true" /> Modifier</>}
          </button>
          <button className="btn btn-secondary" onClick={handleToggle}>
            {data.enabled ? 'Désactiver' : 'Activer'}
          </button>
          <button className="btn btn-secondary" onClick={handleDuplicate}>Dupliquer</button>
          <button className="btn btn-danger" onClick={handleDelete}><Trash2 size={15} aria-hidden="true" /> Supprimer</button>
        </div>
      </div>

      <div className="studio-subpage-split">
        {/* Main info */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.1) }}>
          <div className="studio-subpage-glow" style={glass.glow('#4169e1')} />
          {editing ? (
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Modifier</h3>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Nom</label>
                  <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group" style={{ width: 170 }}>
                  <label className="form-label">Continent</label>
                  <select className="form-select" value={form.continentId} onChange={e => setForm(f => ({ ...f, continentId: e.target.value }))}>
                    {CONTINENTS.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Capitale</label>
                  <input className="form-input" value={form.capital} onChange={e => setForm(f => ({ ...f, capital: e.target.value }))} />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Population</label>
                  <input className="form-input" value={form.population} onChange={e => setForm(f => ({ ...f, population: e.target.value }))} />
                </div>
              </div>
              <button className="btn btn-primary" onClick={handleSave}>Enregistrer</button>
            </div>
          ) : (
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Informations</h3>
              {data.description && <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6, marginBottom: 16 }}>{data.description}</p>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 }}>Capitale</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, marginTop: 4 }}>{data.capital || '—'}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 }}>Population</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, marginTop: 4 }}>{data.population || '—'}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Stats sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.2) }}>
            <div className="studio-subpage-glow" style={glass.glow('#ffd700')} />
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>Statistiques</h3>
            {[
              { label: 'Catégories', value: stats.categories, color: '#3b82f6' },
              { label: 'Questions', value: stats.questions, color: '#4169e1' },
              { label: 'Difficulté moy.', value: stats.avgDifficulty.toFixed(1), color: '#ffd700' },
              { label: 'Joueurs', value: stats.players, color: '#10b981' },
              { label: 'Parties', value: stats.games, color: '#06b6d4' },
              { label: 'XP distribués', value: stats.xp.toLocaleString(), color: '#ec4899' },
              { label: 'Coins distribués', value: stats.coins.toLocaleString(), color: '#f97316' },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(30,41,59,0.5)' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{s.label}</span>
                <span style={{ color: s.color, fontSize: 13, fontWeight: 700 }}>{s.value}</span>
              </div>
            ))}
          </div>

          {/* Categories */}
          <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.3) }}>
            <div className="studio-subpage-glow" style={glass.glow('#10b981')} />
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>Catégories</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {CONTINENTAL_CATS.map(cat => (
                <span key={cat} className="tag tag-cyan" style={{ textTransform: 'capitalize' }}>{cat}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
