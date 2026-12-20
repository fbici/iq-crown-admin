import { Gift } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { doc, onSnapshot, updateDoc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { IAdRewards } from '../../interfaces';
import { glass, colors, anim } from './styles';

const defaultRewards: IAdRewards = {
  coinsBonus: 50, xpBonus: 25, timeBonusSeconds: 0, jokersBonus: 0,
  chestRewardEnabled: false, chestRewardCoins: 100, dailyChallengeReroll: false,
};

const Toggle: React.FC<{ enabled: boolean; onToggle: () => void }> = ({ enabled, onToggle }) => (
  <button style={glass.toggle(enabled)} onClick={onToggle}>
    <div style={glass.toggleDot(enabled)} />
  </button>
);

const RewardField: React.FC<{
  label: string; value: number; onChange: (v: number) => void;
  suffix: string; color: string; icon: React.ReactNode; min?: number; max?: number;
}> = ({ label, value, onChange, suffix, color, icon, min = 0, max = 9999 }) => (
  <div style={{
    background: 'rgba(22, 22, 42, 0.6)', border: '1px solid rgba(30,41,59,0.5)',
    borderRadius: 14, padding: 16, display: 'flex', alignItems: 'center', gap: 14,
  }}>
    <div style={{ padding: 10, borderRadius: 12, background: `${color}15`, color, flexShrink: 0 }}>
      {icon}
    </div>
    <div style={{ flex: 1 }}>
      <div style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 600 }}>{label}</div>
      <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>Récompense pour pub regardée</div>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <input
        type="number"
        className="form-input"
        value={value}
        onChange={e => onChange(Math.min(max, Math.max(min, parseInt(e.target.value) || 0)))}
        style={{ width: 80, textAlign: 'right', height: 36, fontSize: 14 }}
      />
      <span style={{ color: 'var(--text-muted)', fontSize: 12, minWidth: 40 }}>{suffix}</span>
    </div>
  </div>
);

export const RewardsPage: React.FC = () => {
  const [rewards, setRewards] = useState<IAdRewards>(defaultRewards);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'game_config', 'ad_rewards'), (snap) => {
      if (snap.exists()) setRewards({ ...defaultRewards, ...snap.data() } as IAdRewards);
    });
    return () => unsub();
  }, []);

  const update = async (partial: Partial<IAdRewards>) => {
    const newRewards = { ...rewards, ...partial };
    setRewards(newRewards);
    setSaving(true);
    try {
      await setDoc(doc(db, 'game_config', 'ad_rewards'), newRewards, { merge: true });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) { logger.error(e); }
    setSaving(false);
  };

  const rewardFields = [
    { label: 'Coins bonus', key: 'coinsBonus' as const, suffix: 'coins', color: colors.gold, icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg> },
    { label: 'XP bonus', key: 'xpBonus' as const, suffix: 'XP', color: colors.violet, icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg> },
    { label: 'Temps bonus', key: 'timeBonusSeconds' as const, suffix: 'sec', color: colors.cyan, icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg> },
    { label: 'Jokers bonus', key: 'jokersBonus' as const, suffix: 'jokers', color: colors.pink, icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1z"/></svg> },
  ];

  return (
    <div style={anim.fadeIn}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 className="page-title studio-subpage-title"><Gift className="template-section-icon" size={24} aria-hidden="true" /> Récompenses Publicités
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Configurez les récompenses distribuées pour chaque pub regardée</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {saving && <span className="tag tag-blue">Sauvegarde...</span>}
          {saved && <span className="tag tag-green">Enregistré ✓</span>}
        </div>
      </div>

      {/* Main Rewards */}
      <div className="studio-subpage-panel" style={{ ...glass.card, marginBottom: 20, ...anim.slideIn(0.1) }}>
        <div className="studio-subpage-glow" style={glass.glow(colors.gold)} />
        <h3 style={glass.sectionTitle}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={colors.gold}><path d="M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2z"/></svg>
          Récompenses de base
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {rewardFields.map(f => (
            <RewardField
              key={f.key}
              label={f.label}
              value={rewards[f.key]}
              onChange={v => update({ [f.key]: v })}
              suffix={f.suffix}
              color={f.color}
              icon={f.icon}
            />
          ))}
        </div>
      </div>

      {/* Special Rewards */}
      <div className="studio-subpage-panel" style={{ ...glass.card, ...anim.slideIn(0.2) }}>
        <div className="studio-subpage-glow" style={glass.glow(colors.pink)} />
        <h3 style={glass.sectionTitle}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={colors.pink}><path d="M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76l1-1.36 1 1.36L15.38 12 17 10.83 14.92 8H20v6z"/></svg>
          Récompenses spéciales
        </h3>

        {/* Chest Reward */}
        <div style={{
          background: 'rgba(22, 22, 42, 0.6)', border: '1px solid rgba(30,41,59,0.5)',
          borderRadius: 14, padding: 16, marginBottom: 12,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 600 }}>Coffre au trésor</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>Bonus aléatoire en regardant une pub</div>
            </div>
            <Toggle enabled={rewards.chestRewardEnabled} onToggle={() => update({ chestRewardEnabled: !rewards.chestRewardEnabled })} />
          </div>
          {rewards.chestRewardEnabled && (
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Coins du coffre</span>
              <input
                type="number" className="form-input"
                value={rewards.chestRewardCoins}
                onChange={e => update({ chestRewardCoins: parseInt(e.target.value) || 0 })}
                style={{ width: 80, textAlign: 'right', height: 32, fontSize: 13 }}
              />
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>coins</span>
            </div>
          )}
        </div>

        {/* Daily Challenge Reroll */}
        <div style={{
          background: 'rgba(22, 22, 42, 0.6)', border: '1px solid rgba(30,41,59,0.5)',
          borderRadius: 14, padding: 16,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 600 }}>Relance Défi du Jour</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>Permet de relancer le défi en regardant une pub</div>
            </div>
            <Toggle enabled={rewards.dailyChallengeReroll} onToggle={() => update({ dailyChallengeReroll: !rewards.dailyChallengeReroll })} />
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="studio-subpage-panel" style={{ ...glass.card, marginTop: 16, ...anim.slideIn(0.3) }}>
        <h3 style={glass.sectionTitle}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={colors.green}><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg>
          Aperçu joueur
        </h3>
        <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 12, padding: 16 }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>Le joueur verra :</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {rewards.coinsBonus > 0 && <span className="tag tag-gold">+{rewards.coinsBonus} Coins</span>}
            {rewards.xpBonus > 0 && <span className="tag tag-violet">+{rewards.xpBonus} XP</span>}
            {rewards.timeBonusSeconds > 0 && <span className="tag tag-cyan">+{rewards.timeBonusSeconds}s</span>}
            {rewards.jokersBonus > 0 && <span className="tag tag-pink">+{rewards.jokersBonus} Jokers</span>}
            {rewards.chestRewardEnabled && <span className="tag tag-orange">Coffre ({rewards.chestRewardCoins} coins)</span>}
            {rewards.dailyChallengeReroll && <span className="tag tag-blue">Relance Défi</span>}
          </div>
        </div>
      </div>
    </div>
  );
};
