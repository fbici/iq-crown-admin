import { Gift } from 'lucide-react';
import React, { useState } from 'react';
import { logger } from '../../utils/logger';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { glass } from '../../styles/glass';

const defaultRewards = {
  first: { coins: 5000, xp: 1000, badge: '🏆 Champion', title: 'Légende', frame: 'gold', avatar: '' },
  second: { coins: 3000, xp: 600, badge: '🥈 Vice-Champion', title: 'Maître', frame: 'silver', avatar: '' },
  third: { coins: 1500, xp: 300, badge: '🥉 Podium', title: 'Expert', frame: 'bronze', avatar: '' },
  top10: { coins: 500, xp: 100, badge: '⭐ Top 10' },
  allParticipants: { coins: 50, xp: 10, badge: '🎯 Participant' },
};

export const TournamentRewardsPage: React.FC = () => {
  const [rewards, setRewards] = useState(defaultRewards);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const updateReward = (tier: string, field: string, value: any) => {
    setRewards(prev => ({ ...prev, [tier]: { ...(prev as any)[tier], [field]: value } }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'game_config', 'tournament_rewards'), rewards, { merge: true });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) { logger.error(e); }
    setSaving(false);
  };

  const tiers = [
    { key: 'first', label: '1er', icon: '🥇', color: '#ffd700', gradient: 'rgba(255,215,0,0.08)' },
    { key: 'second', label: '2ème', icon: '🥈', color: 'var(--text-secondary)', gradient: 'rgba(148,163,184,0.08)' },
    { key: 'third', label: '3ème', icon: '🥉', color: '#cd7f32', gradient: 'rgba(205,127,50,0.08)' },
    { key: 'top10', label: 'Top 10', icon: '⭐', color: '#3b82f6', gradient: 'rgba(59,130,246,0.08)' },
    { key: 'allParticipants', label: 'Tous', icon: '🎯', color: 'var(--text-muted)', gradient: 'rgba(100,116,139,0.08)' },
  ];

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 className="page-title studio-subpage-title"><Gift className="template-section-icon" size={24} aria-hidden="true" /> Récompenses Tournois
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Configurez les récompenses pour chaque palier</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {saving && <span className="tag tag-blue">Sauvegarde...</span>}
          {saved && <span className="tag tag-green">Enregistré ✓</span>}
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>Enregistrer</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {tiers.map((tier, i) => {
          const data = (rewards as any)[tier.key];
          return (
            <div key={tier.key} className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(i * 0.08) }}>
              <div className="studio-subpage-glow" style={glass.glow(tier.color)} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                <span style={{ fontSize: 32 }}>{tier.icon}</span>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>{tier.label}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{tier.key === 'first' ? 'Champion du tournoi' : tier.key === 'second' ? 'Finaliste' : tier.key === 'third' ? 'Troisième' : tier.key === 'top10' ? 'Top 10 du classement' : 'Chaque participant'}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 180px), 1fr))', gap: 12 }}>
                <div>
                  <label className="form-label">Coins</label>
                  <input className="form-input" type="number" value={data.coins} onChange={e => updateReward(tier.key, 'coins', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="form-label">XP</label>
                  <input className="form-input" type="number" value={data.xp} onChange={e => updateReward(tier.key, 'xp', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="form-label">Badge</label>
                  <input className="form-input" value={data.badge || ''} onChange={e => updateReward(tier.key, 'badge', e.target.value)} placeholder="Ex: 🏆 Champion" />
                </div>
                {data.title !== undefined && (
                  <div>
                    <label className="form-label">Titre</label>
                    <input className="form-input" value={data.title || ''} onChange={e => updateReward(tier.key, 'title', e.target.value)} placeholder="Ex: Légende" />
                  </div>
                )}
                {data.frame !== undefined && (
                  <div>
                    <label className="form-label">Cadre</label>
                    <select className="form-select" value={data.frame || ''} onChange={e => updateReward(tier.key, 'frame', e.target.value)}>
                      <option value="">Aucun</option><option value="gold">Gold</option><option value="silver">Silver</option>
                      <option value="bronze">Bronze</option><option value="diamond">Diamond</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
