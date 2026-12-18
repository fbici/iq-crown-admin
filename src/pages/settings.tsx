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
    await updateDoc(doc(db, 'game_config', 'current'), safe);
    setConfig(safe);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
          Retour
        </button>
        <h2 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 22, fontWeight: 700 }}>Parametres</h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Appearance */}
        <div style={{ background: isLight ? '#ffffff' : '#16162a', border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, borderRadius: 16, padding: 24 }}>
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Apparence</h3>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}` }}>
            <div>
              <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 13, fontWeight: 500 }}>Theme</div>
              <div style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 11, marginTop: 2 }}>{isLight ? 'Mode clair' : 'Mode sombre'}</div>
            </div>
            <button
              onClick={handleToggleTheme}
              style={{
                width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
                background: isLight ? '#ffd700' : '#4169e1',
                position: 'relative', transition: 'background 0.2s',
              }}
            >
              <div style={{
                width: 18, height: 18, borderRadius: '50%', background: 'white',
                position: 'absolute', top: 3,
                left: isLight ? 23 : 3,
                transition: 'left 0.2s',
              }} />
            </button>
          </div>

          <div style={{ padding: '12px 0' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <div
                onClick={() => { document.body.className = 'dark'; localStorage.setItem('theme', 'dark'); }}
                style={{
                  flex: 1, padding: 16, borderRadius: 10, cursor: 'pointer', textAlign: 'center',
                  background: !isLight ? 'rgba(65,105,225,0.15)' : (isLight ? '#f1f5f9' : '#0f172a'),
                  border: `2px solid ${!isLight ? '#4169e1' : (isLight ? '#e2e8f0' : '#1e293b')}`,
                  transition: 'all 0.2s',
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill={isLight ? '#94a3b8' : '#4169e1'} style={{ marginBottom: 6 }}><path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1z"/></svg>
                <div style={{ color: isLight ? '#94a3b8' : '#f1f5f9', fontSize: 12, fontWeight: 500 }}>Sombre</div>
              </div>
              <div
                onClick={() => { document.body.className = 'light'; localStorage.setItem('theme', 'light'); }}
                style={{
                  flex: 1, padding: 16, borderRadius: 10, cursor: 'pointer', textAlign: 'center',
                  background: isLight ? 'rgba(255,215,0,0.15)' : (isLight ? '#f1f5f9' : '#0f172a'),
                  border: `2px solid ${isLight ? '#ffd700' : (isLight ? '#e2e8f0' : '#1e293b')}`,
                  transition: 'all 0.2s',
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill={isLight ? '#ffd700' : '#94a3b8'} style={{ marginBottom: 6 }}><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/></svg>
                <div style={{ color: isLight ? '#0f172a' : '#94a3b8', fontSize: 12, fontWeight: 500 }}>Clair</div>
              </div>
            </div>
          </div>
        </div>

        {/* Game Modes */}
        <div style={{ background: isLight ? '#ffffff' : '#16162a', border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, borderRadius: 16, padding: 24 }}>
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Modes de jeu</h3>
          {[
            { key: 'quizEnabled', label: 'Quiz' },
            { key: 'millionaireEnabled', label: 'Millionnaire' },
            { key: 'dailyChallengeEnabled', label: 'Defi du jour' },
            { key: 'adsEnabled', label: 'Publicites' },
            { key: 'maintenance', label: 'Mode Maintenance' },
            { key: 'forceUpdate', label: 'Mise a jour forcee' },
          ].map(item => (
            <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}` }}>
              <span style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: 13 }}>{item.label}</span>
              <button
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
        <div style={{ background: isLight ? '#ffffff' : '#16162a', border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, borderRadius: 16, padding: 24 }}>
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Recompenses & Versions</h3>
          <div className="form-group">
            <label className="form-label">Coins quotidiens</label>
            <input className="form-input" type="number" value={config.dailyRewardCoins || 0} onChange={e => setConfig({ ...config, dailyRewardCoins: parseInt(e.target.value) || 0 })} />
          </div>
          <div className="form-group">
            <label className="form-label">Version minimum</label>
            <input className="form-input" value={config.minimumVersion || ''} onChange={e => setConfig({ ...config, minimumVersion: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Derniere version</label>
            <input className="form-input" value={config.latestVersion || ''} onChange={e => setConfig({ ...config, latestVersion: e.target.value })} />
          </div>
        </div>

        {/* Info */}
        <div style={{ background: isLight ? '#ffffff' : '#16162a', border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, borderRadius: 16, padding: 24 }}>
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Systeme</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              { label: 'Projet Firebase', value: 'iq-arena-b7804' },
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

      <div style={{ marginTop: 24, display: 'flex', gap: 10, alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement...' : saved ? 'Enregistre !' : 'Enregistrer les parametres'}
        </button>
        {saved && <span style={{ color: '#10b981', fontSize: 13 }}>Sauvegarde avec succes</span>}
      </div>
    </div>
  );
};
