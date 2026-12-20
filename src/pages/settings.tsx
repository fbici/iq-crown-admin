import { ArrowLeft, Gamepad2, Gift, Info, Monitor, Moon, Palette, RotateCcw, Save, Sun } from 'lucide-react';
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
    setLoading(true);
    setSaveError(false);
    setSaved(false);
    try {
      const docSnap = await getDoc(doc(db, 'game_config', 'current'));
      setConfig(docSnap.exists() ? docSnap.data() : null);
    } catch (e) { logger.error(e); setConfig(null); }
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

  const chooseTheme = (option: 'dark' | 'light') => {
    document.body.classList.toggle('light', option === 'light');
    localStorage.setItem('theme', option);
  };

  if (loading) return <div className="panel studio-data-state" role="status">Chargement des paramètres…</div>;
  if (!config) return <div className="panel studio-data-state" role="alert">Configuration indisponible. <button className="btn btn-secondary" onClick={loadConfig}>Réessayer</button></div>;

  const modes = [
    ['quizEnabled', 'Quiz'], ['millionaireEnabled', 'Millionnaire'], ['dailyChallengeEnabled', 'Défi du jour'],
    ['adsEnabled', 'Publicités'], ['maintenance', 'Mode maintenance'], ['forceUpdate', 'Mise à jour forcée'],
  ];

  return (
    <div className="template-settings">
      <div className="page-header studio-back-heading">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Retour</button>
        <h1 className="page-title">Paramètres</h1>
      </div>
      <div className="template-settings-columns">
        <div className="template-settings-stack">
          <section className="panel template-settings-card">
            <h2><Palette /> Apparence</h2>
            <div className="template-theme-row"><span>Thème<small>{isLight ? 'Mode clair' : 'Mode sombre'}</small></span>
              <button className="template-switch" type="button" role="switch" aria-label="Mode sombre" aria-checked={!isLight} onClick={() => chooseTheme(isLight ? 'dark' : 'light')} />
            </div>
            <div className="studio-theme-options" aria-label="Choisir un thème">
              <button type="button" aria-pressed={!isLight} onClick={() => chooseTheme('dark')}><Moon size={30} />Sombre</button>
              <button type="button" aria-pressed={isLight} onClick={() => chooseTheme('light')}><Sun size={30} />Clair</button>
            </div>
          </section>
          <section className="panel template-settings-card">
            <h2><Gift /> Récompenses et versions</h2>
            <div className="form-group"><label className="form-label" htmlFor="settings-coins">Coins quotidiens</label>
              <input id="settings-coins" className="form-input" type="number" min={0} max={10000} value={config.dailyRewardCoins ?? 0} onChange={e => setConfig({ ...config, dailyRewardCoins: Number(e.target.value) })} /></div>
            <div className="form-group"><label className="form-label" htmlFor="settings-min">Version minimum</label>
              <input id="settings-min" className="form-input" value={config.minimumVersion ?? ''} onChange={e => setConfig({ ...config, minimumVersion: e.target.value })} /></div>
            <div className="form-group"><label className="form-label" htmlFor="settings-latest">Dernière version</label>
              <input id="settings-latest" className="form-input" value={config.latestVersion ?? ''} onChange={e => setConfig({ ...config, latestVersion: e.target.value })} /></div>
          </section>
        </div>
        <div className="template-settings-stack">
          <section className="panel template-settings-card">
            <h2><Gamepad2 /> Modes de jeu</h2>
            <div className="template-mode-rows">{modes.map(([key, label]) => <div className="template-mode-row" key={key}>
              <span>{label}</span><button className="template-switch" type="button" role="switch" aria-label={label} aria-checked={Boolean(config[key])} onClick={() => setConfig({ ...config, [key]: !config[key] })} />
            </div>)}</div>
          </section>
          <section className="panel template-settings-card">
            <h2><Monitor /> Système</h2>
            <dl className="template-system"><div><dt>Projet Firebase</dt><dd>{db.app.options.projectId ?? '—'}</dd></div><div><dt>Package</dt><dd>com.iqarena.app</dd></div></dl>
            <p className="template-system-note"><Info size={15} /> Ces informations sont en lecture seule.</p>
          </section>
        </div>
      </div>
      <div className="studio-config-actions">
        {saveError && <span role="alert">Impossible d’enregistrer les paramètres.</span>}
        {saved && !saveError && <span role="status">Paramètres enregistrés.</span>}
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}><Save size={16} /> {saving ? 'Enregistrement…' : 'Enregistrer'}</button>
        <button className="btn btn-secondary" disabled={saving} onClick={loadConfig}><RotateCcw size={16} /> Réinitialiser</button>
      </div>
    </div>
  );
};
