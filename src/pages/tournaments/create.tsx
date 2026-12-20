import { Trophy } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { STANDARD_CATS, CONTINENTAL_CATS } from '../../config/continentalData';
import { stripHtml } from '../../utils/validation';
import { logger } from '../../utils/logger';
import { glass } from '../../styles/glass';

const defaultRewards = {
  first: { coins: 5000, xp: 1000, badge: '', title: '', frame: '', avatar: '' },
  second: { coins: 3000, xp: 600, badge: '', title: '' },
  third: { coins: 1500, xp: 300, badge: '', title: '' },
  top10: { coins: 500, xp: 100, badge: '' },
  allParticipants: { coins: 50, xp: 10, badge: '' },
};

export const CreateTournamentPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('id');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '', description: '', image: '', color: '#4169e1', icon: '🏆',
    startDate: '', endDate: '', seasonId: '',
    gameMode: 'quiz', categories: [] as string[], leagues: ['bronze', 'silver', 'gold', 'platinum', 'diamond'],
    languages: ['fr', 'en'], maxParticipants: 100,
    status: 'draft',
  });
  const [rewards, setRewards] = useState(defaultRewards);
  const [seasons, setSeasons] = useState<any[]>([]);

  useEffect(() => {
    loadSeasons();
    if (editId) loadTournament(editId);
  }, [editId]);

  const loadSeasons = async () => {
    const snap = await getDocs(collection(db, 'seasons')).catch(() => ({ docs: [] }));
    setSeasons(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  const loadTournament = async (id: string) => {
    const snap = await getDoc(doc(db, 'tournaments', id));
    if (snap.exists()) {
      const data = snap.data();
      setForm({
        name: data.name || '', description: data.description || '', image: data.image || '',
        color: data.color || '#4169e1', icon: data.icon || '🏆',
        startDate: data.startDate?.slice(0, 10) || '', endDate: data.endDate?.slice(0, 10) || '',
        seasonId: data.seasonId || '', gameMode: data.gameMode || 'quiz',
        categories: data.categories || [], leagues: data.leagues || ['bronze', 'silver', 'gold', 'platinum', 'diamond'],
        languages: data.languages || ['fr', 'en'], maxParticipants: data.maxParticipants || 100,
        status: data.status || 'draft',
      });
      if (data.rewardsConfig) setRewards(data.rewardsConfig);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setError('Le nom du tournoi est requis.'); return; }
    setSaving(true);
    setError('');
    const data = {
      name: stripHtml(form.name.trim()),
      description: stripHtml(form.description.trim()),
      image: form.image.trim(),
      color: form.color,
      icon: form.icon,
      startDate: form.startDate ? new Date(form.startDate).toISOString() : null,
      endDate: form.endDate ? new Date(form.endDate).toISOString() : null,
      seasonId: form.seasonId,
      gameMode: form.gameMode,
      categories: form.categories,
      leagues: form.leagues,
      languages: form.languages,
      maxParticipants: form.maxParticipants,
      status: form.status,
      rewardsConfig: rewards, updatedAt: new Date().toISOString(),
    };
    try {
      if (editId) { await updateDoc(doc(db, 'tournaments', editId), data); }
      else { await addDoc(collection(db, 'tournaments'), { ...data, currentParticipants: 0, questionsCount: 0, gamesPlayed: 0, xpDistributed: 0, coinsDistributed: 0, adRevenue: 0, createdAt: new Date().toISOString() }); }
      navigate('/tournaments');
    } catch (e) {
      logger.error(e);
      setError(`Échec de l'enregistrement : ${(e as Error)?.message || 'erreur inconnue'}`);
    } finally {
      setSaving(false);
    }
  };

  // Statut: en création, simple pré-sélection locale. En édition,
  // sauvegarde IMMEDIATE (sinon changer de page perd le changement —
  // c'est ainsi que le tournoi est resté bloqué en « published »).
  const setStatus = async (s: string) => {
    if (s === form.status) return;
    const prev = form.status;
    setForm(f => ({ ...f, status: s }));
    setError('');
    if (!editId) return;
    try {
      await updateDoc(doc(db, 'tournaments', editId), { status: s, updatedAt: new Date().toISOString() });
    } catch (e) {
      logger.error(e);
      setForm(f => ({ ...f, status: prev }));
      setError(`Échec de l'enregistrement du statut : ${(e as Error)?.message || 'erreur inconnue'}`);
    }
  };

  const toggleCategory = (cat: string) => {
    setForm(f => ({ ...f, categories: f.categories.includes(cat) ? f.categories.filter(c => c !== cat) : [...f.categories, cat] }));
  };

  const statusOptions = ['draft', 'published', 'active', 'ended', 'cancelled'];
  const statusLabels: Record<string, string> = {
    draft: 'Brouillon — masqué des joueurs',
    published: 'Publié — visible, à venir',
    active: 'Actif — en cours, jouable',
    ended: 'Terminé',
    cancelled: 'Annulé',
  };
  const statusColors: Record<string, string> = { draft: 'var(--text-muted)', published: '#3b82f6', active: '#10b981', ended: '#ffd700', cancelled: '#ef4444' };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-secondary" onClick={() => navigate('/tournaments')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
          Retour
        </button>
        <h2 className="page-title studio-subpage-title"><Trophy className="template-section-icon" size={24} aria-hidden="true" /> {editId ? 'Modifier' : 'Créer'} un tournoi</h2>
      </div>

      <div className="studio-subpage-split">
        {/* Main form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Basic info */}
          <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.1) }}>
            <div className="studio-subpage-glow" style={glass.glow(form.color)} />
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Informations générales</h3>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 40 }}>{form.icon}</span>
              <div style={{ flex: 1 }}>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nom du tournoi" style={{ fontSize: 18, fontWeight: 700 }} />
              </div>
            </div>
            <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Description..." rows={3} />
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <div className="form-group" style={{ width: 80 }}><label className="form-label">Icône</label><input className="form-input" value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} style={{ textAlign: 'center', fontSize: 20 }} /></div>
              <div className="form-group" style={{ width: 120 }}><label className="form-label">Couleur</label><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} style={{ width: 40, height: 40, border: 'none', borderRadius: 8, cursor: 'pointer' }} /><input className="form-input" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} /></div></div>
              <div className="form-group" style={{ flex: 1 }}><label className="form-label">Image URL</label><input className="form-input" value={form.image} onChange={e => setForm(f => ({ ...f, image: e.target.value }))} /></div>
            </div>
          </div>

          {/* Schedule */}
          <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.2) }}>
            <div className="studio-subpage-glow" style={glass.glow('#3b82f6')} />
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Planning</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <div className="form-group" style={{ flex: 1 }}><label className="form-label">Date début</label><input className="form-input" type="datetime-local" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></div>
              <div className="form-group" style={{ flex: 1 }}><label className="form-label">Date fin</label><input className="form-input" type="datetime-local" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></div>
            </div>
            <div className="form-group"><label className="form-label">Saison</label>
              <select className="form-select" value={form.seasonId} onChange={e => setForm(f => ({ ...f, seasonId: e.target.value }))}>
                <option value="">Aucune saison</option>
                {seasons.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>

          {/* Game config */}
          <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.3) }}>
            <div className="studio-subpage-glow" style={glass.glow('#10b981')} />
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Configuration</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <div className="form-group" style={{ flex: 1 }}><label className="form-label">Mode de jeu</label>
                <select className="form-select" value={form.gameMode} onChange={e => setForm(f => ({ ...f, gameMode: e.target.value }))}>
                  <option value="quiz">Quiz</option><option value="millionaire">Millionnaire</option>
                  <option value="daily">Défi du jour</option><option value="continental">Continental</option><option value="mixed">Mixte</option>
                </select>
              </div>
              <div className="form-group" style={{ width: 140 }}><label className="form-label">Max participants</label><input className="form-input" type="number" value={form.maxParticipants} onChange={e => setForm(f => ({ ...f, maxParticipants: parseInt(e.target.value) || 100 }))} /></div>
            </div>
            <div className="form-group"><label className="form-label">Catégories</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {STANDARD_CATS.map(cat => (
                  <button key={cat} className="btn" onClick={() => toggleCategory(cat)} style={{
                    padding: '4px 10px', fontSize: 11,
                    background: form.categories.includes(cat) ? 'rgba(65,105,225,0.15)' : 'var(--bg-input)',
                    border: `1px solid ${form.categories.includes(cat) ? '#4169e1' : 'var(--border)'}`,
                    color: form.categories.includes(cat) ? '#4169e1' : 'var(--text-muted)',
                  }}>{cat.replace(/_/g, ' ')}</button>
                ))}
              </div>
            </div>
            <div className="form-group"><label className="form-label">Ligues</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {['bronze', 'silver', 'gold', 'platinum', 'diamond', 'legend'].map(league => (
                  <button key={league} className="btn" onClick={() => setForm(f => ({
                    ...f, leagues: f.leagues.includes(league) ? f.leagues.filter(l => l !== league) : [...f.leagues, league]
                  }))} style={{
                    padding: '4px 10px', fontSize: 11, textTransform: 'capitalize',
                    background: form.leagues.includes(league) ? 'rgba(65,105,225,0.15)' : 'var(--bg-input)',
                    border: `1px solid ${form.leagues.includes(league) ? '#4169e1' : 'var(--border)'}`,
                    color: form.leagues.includes(league) ? '#4169e1' : 'var(--text-muted)',
                  }}>{league}</button>
                ))}
              </div>
            </div>
            <div className="form-group"><label className="form-label">Langues</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {['fr', 'en', 'es', 'ar', 'pt', 'zh', 'ja', 'ko', 'de', 'hi', 'ru', 'sw'].map(lang => (
                  <button key={lang} className="btn" onClick={() => setForm(f => ({
                    ...f, languages: f.languages.includes(lang) ? f.languages.filter(l => l !== lang) : [...f.languages, lang]
                  }))} style={{
                    padding: '4px 10px', fontSize: 11, textTransform: 'uppercase',
                    background: form.languages.includes(lang) ? 'rgba(65,105,225,0.15)' : 'var(--bg-input)',
                    border: `1px solid ${form.languages.includes(lang) ? '#4169e1' : 'var(--border)'}`,
                    color: form.languages.includes(lang) ? '#4169e1' : 'var(--text-muted)',
                  }}>{lang}</button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Status */}
          <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.2) }}>
            <div className="studio-subpage-glow" style={glass.glow(statusColors[form.status])} />
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>Statut</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {statusOptions.map(s => (
                <button key={s} className="btn" onClick={() => setStatus(s)} style={{
                  justifyContent: 'flex-start', padding: '10px 14px', textAlign: 'left',
                  background: form.status === s ? `${statusColors[s]}18` : 'transparent',
                  border: `1px solid ${form.status === s ? statusColors[s] : 'transparent'}`,
                  color: form.status === s ? statusColors[s] : 'var(--text-muted)',
                }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: statusColors[s], flexShrink: 0 }} />
                  {statusLabels[s]}
                </button>
              ))}
            </div>
            {editId && (
              <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 8, lineHeight: 1.4 }}>
                Le statut est enregistré immédiatement dès qu'il est cliqué.
              </p>
            )}
          </div>

          {/* Rewards preview */}
          <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.3) }}>
            <div className="studio-subpage-glow" style={glass.glow('#ffd700')} />
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>Récompenses</h3>
            {[
              { label: '1er', data: rewards.first, color: '#ffd700' },
              { label: '2ème', data: rewards.second, color: 'var(--text-secondary)' },
              { label: '3ème', data: rewards.third, color: '#cd7f32' },
              { label: 'Top 10', data: rewards.top10, color: '#3b82f6' },
              { label: 'Tous', data: rewards.allParticipants, color: 'var(--text-muted)' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(30,41,59,0.5)' }}>
                <span style={{ color: r.color, fontSize: 12, fontWeight: 600 }}>{r.label}</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="tag tag-gold" style={{ fontSize: 10 }}>{r.data.coins}c</span>
                  <span className="tag tag-violet" style={{ fontSize: 10 }}>{r.data.xp}xp</span>
                </div>
              </div>
            ))}
            <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 8, fontSize: 12 }} onClick={() => navigate('/tournaments/rewards')}>
              Modifier les récompenses
            </button>
          </div>

          {/* Save */}
          {error && (
            <div className="studio-subpage-panel" style={{ ...glass.card, border: '1px solid #ef4444', padding: '12px 14px' }}>
              <p style={{ color: '#fca5a5', fontSize: 12, fontWeight: 600, margin: 0 }}>{error}</p>
            </div>
          )}
          <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ justifyContent: 'center', padding: '14px' }}>
            {saving ? 'Enregistrement...' : editId ? 'Enregistrer' : 'Créer le tournoi'}
          </button>
        </div>
      </div>
    </div>
  );
};
