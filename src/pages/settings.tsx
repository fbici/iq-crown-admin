import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logger } from '../utils/logger';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useTheme } from '../hooks/useTheme';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isLight = theme === 'light';
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadConfig(); }, []);

  const loadConfig = async () => {
    try {
      const docSnap = await getDoc(doc(db, 'game_config', 'current'));
      if (docSnap.exists()) setConfig(docSnap.data());
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    const safe = { ...config };
    safe.dailyRewardCoins = Math.max(0, Math.min(10000, Number(safe.dailyRewardCoins) || 0));
    safe.minimumVersion = String(safe.minimumVersion || '').substring(0, 20);
    safe.latestVersion = String(safe.latestVersion || '').substring(0, 20);
    setSaveError(false);
    setSaved(false);
    try {
      await updateDoc(doc(db, 'game_config', 'current'), safe);
      setConfig(safe);
      setSaved(true);
    } catch (error) {
      logger.error(error);
      setSaveError(true);
    } finally { setSaving(false); }
  };

  const handleToggleTheme = () => {
    const newTheme = document.body.classList.contains('light') ? 'dark' : 'light';
    document.body.className = newTheme === 'light' ? 'light' : '';
    localStorage.setItem('theme', newTheme);
  };

  if (loading) return <div style={{ color: isLight ? '#94a3b8' : '#64748b', textAlign: 'center', padding: 40 }}>Chargement...</div>;
  if (!config) return <div style={{ color: isLight ? '#94a3b8' : '#64748b', textAlign: 'center', padding: 40 }}>Aucune configuration trouvee</div>;

  return (
    <div>
      <div className="page-header studio-back-heading">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
          Retour
        </button>
        <h2 className="page-title">Paramètres</h2>
      </div>

      <div className="studio-config-grid">
        {/* Appearance */}
        <div className="panel studio-config-card">
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Apparence</h3>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}` }}>
            <div>
              <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 13, fontWeight: 500 }}>Theme</div>
              <div style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 11, marginTop: 2 }}>{isLight ? 'Mode clair' : 'Mode sombre'}</div>
            </div>
            <button
              role="switch" aria-label="Mode sombre" aria-checked={!isLight}
              onClick={handleToggleTheme}
              style={{
                width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
                background: isLight ? '#334155' : 'var(--studio-primary)',
                position: 'relative', transition: 'background 0.2s',
              }}
            >
              <div style={{
                width: 18, height: 18, borderRadius: '50%', background: 'white',
                position: 'absolute', top: 3,
                left: isLight ? 3 : 23,
                transition: 'left 0.2s',
              }} />
            </button>
          </div>

          <div className="studio-theme-options" aria-label="Choisir un thème">
            {(['dark', 'light'] as const).map(option => <button key={option} type="button" aria-pressed={theme === option} onClick={() => {
              document.body.classList.toggle('light', option === 'light');
              localStorage.setItem('theme', option);
            }}><span aria-hidden="true">{option === 'dark' ? '☾' : '☀'}</span>{option === 'dark' ? 'Sombre' : 'Clair'}</button>)}
          </div>
        </div>

        {/* Game Modes */}
        <div className="panel studio-config-card">
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Modes de jeu</h3>
          {[
            { key: 'quizEnabled', label: 'Quiz' },
            { key: 'millionaireEnabled', label: 'Millionnaire' },
            { key: 'dailyChallengeEnabled', label: 'Défi du jour' },
            { key: 'adsEnabled', label: 'Publicités' },
            { key: 'maintenance', label: 'Mode Maintenance' },
            { key: 'forceUpdate', label: 'Mise à jour forcée' },
          ].map(item => (
            <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}` }}>
              <span style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: 13 }}>{item.label}</span>
              <button
                role="switch" aria-label={item.label} aria-checked={Boolean(config[item.key])}
                onClick={() => setConfig({ ...config, [item.key]: !config[item.key] })}
                style={{
                  width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
                  background: config[item.key] ? '#4169e1' : (isLight ? '#cbd5e1' : '#334155'),
                  position: 'relative', transition: 'background 0.2s',
                }}
              >
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', background: 'white',
                  position: 'absolute', top: 3,
                  left: config[item.key] ? 23 : 3,
                  transition: 'left 0.2s',
                }} />
              </button>
            </div>
          ))}
        </div>

        {/* Rewards & Versions */}
        <div className="panel studio-config-card">
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Récompenses et versions</h3>
          <div className="form-group">
            <label className="form-label">Coins quotidiens</label>
            <input className="form-input" type="number" value={config.dailyRewardCoins || 0} onChange={e => setConfig({ ...config, dailyRewardCoins: parseInt(e.target.value) || 0 })} />
          </div>
          <div className="form-group">
            <label className="form-label">Version minimum</label>
            <input className="form-input" value={config.minimumVersion || ''} onChange={e => setConfig({ ...config, minimumVersion: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Dernière version</label>
            <input className="form-input" value={config.latestVersion || ''} onChange={e => setConfig({ ...config, latestVersion: e.target.value })} />
          </div>
        </div>

        {/* Info */}
        <div className="panel studio-config-card">
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Système</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              { label: 'Projet Firebase', value: db.app.options.projectId || '—' },
              { label: 'Package', value: 'com.iqarena.app' },
              { label: 'Version app', value: config.latestVersion || '—' },
              { label: 'Version min.', value: config.minimumVersion || '—' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${isLight ? '#f1f5f9' : '#1e293b'}` }}>
                <span style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 12 }}>{item.label}</span>
                <span style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 12, fontWeight: 500, fontFamily: 'monospace' }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="studio-config-actions">
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement...' : saved ? 'Enregistre !' : 'Enregistrer les parametres'}
        </button>
        <button className="btn btn-secondary" disabled={saving} onClick={loadConfig}>↺ Réinitialiser</button>
        {saveError && <span role="alert">Impossible d’enregistrer les paramètres.</span>}
        {saved && <span style={{ color: '#10b981', fontSize: 13 }}>Sauvegarde avec succes</span>}
      </div>
    </div>
  );
};
