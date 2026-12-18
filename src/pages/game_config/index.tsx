import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { logAudit } from '../../utils/audit';

interface GameConfig {
  maintenance: boolean;
  adsEnabled: boolean;
  quizEnabled: boolean;
  millionaireEnabled: boolean;
  dailyChallengeEnabled: boolean;
  dailyRewardXp: number;
  dailyRewardCoins: number;
  minimumVersion: string;
  latestVersion: string;
  forceUpdate: boolean;
  updatedAt?: unknown;
}

const DEFAULTS: GameConfig = {
  maintenance: false,
  adsEnabled: true,
  quizEnabled: true,
  millionaireEnabled: true,
  dailyChallengeEnabled: true,
  dailyRewardXp: 100,
  dailyRewardCoins: 50,
  minimumVersion: '1.0.0',
  latestVersion: '1.0.0',
  forceUpdate: false,
};

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; danger?: boolean }> = ({
  checked, onChange, label, hint, danger,
}) => (
  <div style={{
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    background: 'var(--bg-input, #1a1a2e)', border: '1px solid var(--border)',
    borderRadius: 10, padding: '12px 14px',
  }}>
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, color: danger && checked ? '#ef4444' : '#f1f5f9' }}>{label}</div>
      {hint && <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{hint}</div>}
    </div>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      style={{
        width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
        background: checked ? (danger ? '#ef4444' : '#10b981') : '#334155',
        position: 'relative', transition: 'background 0.2s', flexShrink: 0,
      }}
    >
      <span style={{
        position: 'absolute', top: 3, left: checked ? 23 : 3,
        width: 18, height: 18, borderRadius: '50%', background: '#fff',
        transition: 'left 0.2s', display: 'block',
      }} />
    </button>
  </div>
);

const NumberField: React.FC<{ label: string; value: number; onChange: (v: number) => void; min?: number }> = ({
  label, value, onChange, min = 0,
}) => (
  <label style={{ display: 'block' }}>
    <div style={{ fontSize: 11, color: '#64748b', marginBottom: 5 }}>{label}</div>
    <input
      className="form-input" type="number" min={min} value={value}
      onChange={e => onChange(Math.max(min, parseInt(e.target.value || '0', 10)))}
    />
  </label>
);

const TextField: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({ label, value, onChange }) => (
  <label style={{ display: 'block' }}>
    <div style={{ fontSize: 11, color: '#64748b', marginBottom: 5 }}>{label}</div>
    <input className="form-input" type="text" value={value} onChange={e => onChange(e.target.value)} />
  </label>
);

export const GameConfigPage: React.FC = () => {
  const [config, setConfig] = useState<GameConfig>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDoc(doc(db, 'game_config', 'current'));
      if (snap.exists()) {
        setConfig({ ...DEFAULTS, ...(snap.data() as Partial<GameConfig>) });
      } else {
        setConfig(DEFAULTS);
      }
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const set = <K extends keyof GameConfig>(key: K, value: GameConfig[K]) =>
    setConfig(prev => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const before = (await getDoc(doc(db, 'game_config', 'current'))).data() || {};
      const payload = {
        maintenance: config.maintenance,
        adsEnabled: config.adsEnabled,
        quizEnabled: config.quizEnabled,
        millionaireEnabled: config.millionaireEnabled,
        dailyChallengeEnabled: config.dailyChallengeEnabled,
        dailyRewardXp: config.dailyRewardXp,
        dailyRewardCoins: config.dailyRewardCoins,
        minimumVersion: config.minimumVersion,
        latestVersion: config.latestVersion,
        forceUpdate: config.forceUpdate,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'game_config', 'current'), payload, { merge: true });
      await logAudit('update', 'game_config', 'current', {
        oldValue: before,
        newValue: payload,
        details: config.maintenance ? 'MAINTENANCE ACTIVÉE' : 'configuration mise à jour',
      });
      setMsg('✅ Configuration enregistrée — appliquée en direct au jeu (écoute temps réel)');
    } catch (e) {
      logger.error(e);
      setMsg('❌ Erreur lors de l\'enregistrement');
    }
    setSaving(false);
    setTimeout(() => setMsg(''), 4000);
  };

  if (loading) {
    return <div style={{ color: '#64748b', padding: 40, textAlign: 'center' }}>Chargement...</div>;
  }

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 28 }}>⚙️</span> Configuration du jeu
        </h2>
        <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
          <code style={{ background: '#1a1a2e', padding: '2px 6px', borderRadius: 4 }}>game_config/current</code>
          {' — '}appliquée en direct sans redémarrage de l'application
        </p>
      </div>

      {msg && (
        <div style={{
          background: msg.startsWith('✅') ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
          border: `1px solid ${msg.startsWith('✅') ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
          borderRadius: 10, padding: '10px 14px', marginBottom: 16,
          color: msg.startsWith('✅') ? '#10b981' : '#ef4444', fontSize: 13,
        }}>{msg}</div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
        {/* ── État / urgences ── */}
        <div style={{ background: '#16162a', border: '1px solid #1e293b', borderRadius: 16, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', marginBottom: 14 }}>🚨 État général</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Toggle
              checked={config.maintenance} danger
              onChange={v => set('maintenance', v)}
              label="Mode maintenance"
              hint="Coupe l'accès au jeu pour tous les joueurs"
            />
            <Toggle
              checked={config.forceUpdate} danger
              onChange={v => set('forceUpdate', v)}
              label="Forcer la mise à jour"
              hint="Bloque les versions < minimumVersion"
            />
            <Toggle
              checked={config.adsEnabled}
              onChange={v => set('adsEnabled', v)}
              label="Publicités activées"
              hint="Banner + interstitial + rewarded"
            />
          </div>
        </div>

        {/* ── Modes de jeu ── */}
        <div style={{ background: '#16162a', border: '1px solid #1e293b', borderRadius: 16, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', marginBottom: 14 }}>🎮 Modes de jeu</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Toggle checked={config.quizEnabled} onChange={v => set('quizEnabled', v)} label="Quick Quiz" />
            <Toggle checked={config.millionaireEnabled} onChange={v => set('millionaireEnabled', v)} label="Millionnaire" />
            <Toggle checked={config.dailyChallengeEnabled} onChange={v => set('dailyChallengeEnabled', v)} label="Défi du jour" />
          </div>
        </div>

        {/* ── Récompenses ── */}
        <div style={{ background: '#16162a', border: '1px solid #1e293b', borderRadius: 16, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', marginBottom: 14 }}>🎁 Récompenses quotidiennes</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <NumberField label="XP journalier" value={config.dailyRewardXp} onChange={v => set('dailyRewardXp', v)} />
            <NumberField label="Coins journaliers" value={config.dailyRewardCoins} onChange={v => set('dailyRewardCoins', v)} />
          </div>
        </div>

        {/* ── Versions ── */}
        <div style={{ background: '#16162a', border: '1px solid #1e293b', borderRadius: 16, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', marginBottom: 14 }}>📦 Versions</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <TextField label="Version minimum" value={config.minimumVersion} onChange={v => set('minimumVersion', v)} />
            <TextField label="Version latest" value={config.latestVersion} onChange={v => set('latestVersion', v)} />
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 10 }}>
            Si <b>forceUpdate</b> est actif, les joueurs sous <b>minimumVersion</b> sont bloqués au lancement.
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 20, alignItems: 'center' }}>
        <button className="btn" disabled={saving} onClick={handleSave}
          style={{ background: '#ffd700', color: '#0a0a12', fontWeight: 700, padding: '10px 24px' }}>
          {saving ? 'Enregistrement...' : '💾 Enregistrer'}
        </button>
        <button className="btn btn-secondary" onClick={load}>↺ Recharger</button>
      </div>
    </div>
  );
};
