import { MonitorPlay } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { IAdsConfig } from '../../interfaces';
import { glass, colors, anim } from './styles';

const defaultAds: IAdsConfig = {
  adsEnabled: true, rewardedEnabled: true, interstitialEnabled: true, bannerEnabled: true,
  rewardMultiplier: 1.0, interstitialFrequency: 3, rewardedCooldown: 30, bannerRefresh: 30, maxRewardPerDay: 10,
};

// ─── Toggle Component ─────────────────────────────

const Toggle: React.FC<{ enabled: boolean; onToggle: () => void; disabled?: boolean }> = ({ enabled, onToggle, disabled }) => (
  <button
    style={{ ...glass.toggle(enabled), opacity: disabled ? 0.5 : 1 }}
    onClick={onToggle}
    disabled={disabled}
  >
    <div style={glass.toggleDot(enabled)} />
  </button>
);

// ─── Config Field ─────────────────────────────────

const ConfigField: React.FC<{
  label: string; value: number; onChange: (v: number) => void;
  suffix?: string; min?: number; max?: number; step?: number; disabled?: boolean;
}> = ({ label, value, onChange, suffix, min = 0, max = 9999, step = 1, disabled }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid rgba(30,41,59,0.5)' }}>
    <span style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500 }}>{label}</span>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <input
        type="number"
        className="form-input"
        value={value}
        onChange={e => onChange(Math.min(max, Math.max(min, parseFloat(e.target.value) || 0)))}
        min={min} max={max} step={step}
        style={{ width: 100, textAlign: 'right', height: 36, fontSize: 14 }}
        disabled={disabled}
      />
      {suffix && <span style={{ color: 'var(--text-muted)', fontSize: 12, minWidth: 30 }}>{suffix}</span>}
    </div>
  </div>
);

// ─── Ad Config Page ───────────────────────────────

export const AdConfigPage: React.FC<{
  type: 'rewarded' | 'interstitial' | 'banner';
  title: string;
  color: string;
}> = ({ type, title, color }) => {
  const [config, setConfig] = useState<IAdsConfig>(defaultAds);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'game_config', 'ads'), (snap) => {
      if (snap.exists()) setConfig({ ...defaultAds, ...snap.data() } as IAdsConfig);
    });
    return () => unsub();
  }, []);

  const update = async (partial: Partial<IAdsConfig>) => {
    const newConfig = { ...config, ...partial };
    setConfig(newConfig);
    setSaving(true);
    try {
      await updateDoc(doc(db, 'game_config', 'ads'), partial);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) { logger.error(e); }
    setSaving(false);
  };

  const enabledKey = `${type}Enabled` as keyof IAdsConfig;
  const isEnabled = config[enabledKey] as boolean;

  const configFields: Record<string, { label: string; key: keyof IAdsConfig; suffix: string; min: number; max: number; step: number }[]> = {
    rewarded: [
      { label: 'Cooldown entre les vidéos', key: 'rewardedCooldown', suffix: 'sec', min: 5, max: 300, step: 5 },
      { label: 'Récompenses max par jour', key: 'maxRewardPerDay', suffix: '/jour', min: 1, max: 50, step: 1 },
      { label: 'Multiplicateur de récompense', key: 'rewardMultiplier', suffix: 'x', min: 0.5, max: 10, step: 0.1 },
    ],
    interstitial: [
      { label: 'Fréquence (toutes les N parties)', key: 'interstitialFrequency', suffix: 'parties', min: 1, max: 20, step: 1 },
    ],
    banner: [
      { label: 'Rafraîchissement automatique', key: 'bannerRefresh', suffix: 'sec', min: 10, max: 120, step: 5 },
    ],
  };

  const fields = configFields[type] || [];

  return (
    <div style={anim.fadeIn}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 className="page-title studio-subpage-title"><MonitorPlay className="template-section-icon" size={24} aria-hidden="true" /> {title}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Configuration des publicités {type}</p>
        </div>
        {saving && <span className="tag tag-blue">Sauvegarde...</span>}
        {saved && <span className="tag tag-green">Enregistré ✓</span>}
      </div>

      {/* Main Toggle */}
      <div className="studio-subpage-panel" style={{ ...glass.card, marginBottom: 20, ...anim.slideIn(0.1) }}>
        <div className="studio-subpage-glow" style={glass.glow(color)} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 700 }}>Publicités {type}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
              {isEnabled ? 'Activées — les utilisateurs voient ces publicités' : 'Désactivées — masquées pour les utilisateurs'}
            </div>
          </div>
          <Toggle enabled={isEnabled} onToggle={() => update({ [enabledKey]: !isEnabled })} />
        </div>
      </div>

      {/* Config Fields */}
      <div className="studio-subpage-panel" style={{ ...glass.card, ...anim.slideIn(0.2) }}>
        <div className="studio-subpage-glow" style={glass.glow(color)} />
        <h3 style={glass.sectionTitle}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={color}><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
          Paramètres
        </h3>
        {fields.map(f => (
          <ConfigField
            key={f.key}
            label={f.label}
            value={config[f.key] as number}
            onChange={v => update({ [f.key]: v })}
            suffix={f.suffix}
            min={f.min}
            max={f.max}
            step={f.step}
            disabled={!isEnabled}
          />
        ))}
      </div>

      {/* Info Box */}
      <div className="studio-subpage-panel" style={{ ...glass.card, marginTop: 16, border: `1px solid ${color}30`, ...anim.slideIn(0.3) }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ padding: 8, borderRadius: 10, background: `${color}15`, color, flexShrink: 0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          </div>
          <div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6 }}>
              {type === 'rewarded' && 'Les vidéos récompensées sont regardées volontairement par le joueur en échange de bonus (coins, XP, jokers). Le joueur peut annuler à tout moment.'}
              {type === 'interstitial' && 'Les interstitiels s\'affichent automatiquement après un nombre défini de parties. Ne pas en abuser pour ne pas frustrer les joueurs.'}
              {type === 'banner' && 'Les bannières s\'affichent en bas de l\'écran. Elles se rafraîchissent automatiquement selon l\'intervalle défini.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RewardedPage = () => <AdConfigPage type="rewarded" title="Rewarded Ads" color={colors.green} />;
export const InterstitialPage = () => <AdConfigPage type="interstitial" title="Interstitial Ads" color={colors.blue} />;
export const BannerPage = () => <AdConfigPage type="banner" title="Banner Ads" color={colors.cyan} />;
