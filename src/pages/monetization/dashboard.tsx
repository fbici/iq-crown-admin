import React, { useEffect, useState } from 'react';
import { doc, getDoc, onSnapshot, collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { IAdsConfig, IAdRewards, IAdStats } from '../../interfaces';
import { glass, colors, anim } from './styles';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

const defaultAds: IAdsConfig = {
  adsEnabled: true, rewardedEnabled: true, interstitialEnabled: true, bannerEnabled: true,
  rewardMultiplier: 1.0, interstitialFrequency: 3, rewardedCooldown: 30, bannerRefresh: 30, maxRewardPerDay: 10,
};

const defaultRewards: IAdRewards = {
  coinsBonus: 50, xpBonus: 25, timeBonusSeconds: 0, jokersBonus: 0,
  chestRewardEnabled: false, chestRewardCoins: 100, dailyChallengeReroll: false,
};

const KpiCard: React.FC<{
  title: string; value: string | number; icon: React.ReactNode;
  color: string; gradient: string; delay: number; subtitle?: string;
}> = ({ title, value, icon, color, gradient, delay, subtitle }) => (
  <div className="stat-card" style={{ ...glass.card, ...anim.slideIn(delay) }}>
    <div style={glass.glow(color)} />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ padding: 12, borderRadius: 14, background: gradient, color }}>
        {icon}
      </div>
      {subtitle && <span className="tag tag-green">{subtitle}</span>}
    </div>
    <div style={{ ...glass.statValue, color, marginTop: 16 }}>{value}</div>
    <div style={glass.statLabel}>{title}</div>
  </div>
);

export const MonetizationDashboard: React.FC = () => {
  const [adsConfig, setAdsConfig] = useState<IAdsConfig>(defaultAds);
  const [rewards, setRewards] = useState<IAdRewards>(defaultRewards);
  const [stats, setStats] = useState<IAdStats>({
    rewardedViewsToday: 0, interstitialViewsToday: 0, bannerImpressionsToday: 0,
    uniqueViewersToday: 0, totalRewardsGiven: 0, totalCoinsDistributed: 0,
    totalXpDistributed: 0, completionRate: 0,
  });
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubAds = onSnapshot(doc(db, 'game_config', 'ads'), (snap) => {
      if (snap.exists()) setAdsConfig({ ...defaultAds, ...snap.data() } as IAdsConfig);
    });
    const unsubRewards = onSnapshot(doc(db, 'game_config', 'ad_rewards'), (snap) => {
      if (snap.exists()) setRewards({ ...defaultRewards, ...snap.data() } as IAdRewards);
    });

    loadStats();
    loadChartData();

    return () => { unsubAds(); unsubRewards(); };
  }, []);

  const loadStats = async () => {
    try {
      const logsSnap = await getDocs(collection(db, 'ad_reward_logs'));
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      let rewardedToday = 0, interstitialToday = 0, bannerToday = 0;
      let uniqueUsers = new Set<string>();
      let totalRewards = 0, totalCoins = 0, totalXp = 0, completed = 0;

      logsSnap.docs.forEach(d => {
        const log = d.data();
        const ts = log.timestamp?.toDate?.() || new Date(log.timestamp);
        const isToday = ts >= todayStart;

        if (isToday) {
          if (log.adType === 'rewarded') rewardedToday++;
          if (log.adType === 'interstitial') interstitialToday++;
          if (log.adType === 'banner') bannerToday++;
          uniqueUsers.add(log.uid);
        }
        totalRewards++;
        if (log.rewardType === 'coins') totalCoins += log.rewardAmount || 0;
        if (log.rewardType === 'xp') totalXp += log.rewardAmount || 0;
        if (log.adType === 'rewarded') completed++;
      });

      setStats({
        rewardedViewsToday: rewardedToday, interstitialViewsToday: interstitialToday,
        bannerImpressionsToday: bannerToday, uniqueViewersToday: uniqueUsers.size,
        totalRewardsGiven: totalRewards, totalCoinsDistributed: totalCoins,
        totalXpDistributed: totalXp,
        completionRate: logsSnap.size > 0 ? Math.round((completed / logsSnap.size) * 100) : 0,
      });
    } catch (e) { /* stats unavailable */ }
    setLoading(false);
  };

  const loadChartData = async () => {
    try {
      const logsSnap = await getDocs(collection(db, 'ad_reward_logs'));
      const days: Record<string, { rewarded: number; interstitial: number; banner: number }> = {};

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString('fr', { weekday: 'short' });
        days[key] = { rewarded: 0, interstitial: 0, banner: 0 };
      }

      logsSnap.docs.forEach(d => {
        const log = d.data();
        const ts = log.timestamp?.toDate?.() || new Date(log.timestamp);
        const key = ts.toLocaleDateString('fr', { weekday: 'short' });
        if (days[key]) {
          if (log.adType === 'rewarded') days[key].rewarded++;
          else if (log.adType === 'interstitial') days[key].interstitial++;
          else if (log.adType === 'banner') days[key].banner++;
        }
      });

      setChartData(Object.entries(days).map(([name, data]) => ({ name, ...data })));
    } catch (e) { /* chart unavailable */ }
  };

  const kpis = [
    { title: 'Revenus estimés', value: `$${(stats.totalCoinsDistributed * 0.001).toFixed(2)}`, icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>, color: colors.gold, gradient: 'rgba(255,215,0,0.12)' },
    { title: 'Rewarded vues', value: stats.rewardedViewsToday, icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>, color: colors.green, gradient: 'rgba(16,185,129,0.12)' },
    { title: 'Interstitial vues', value: stats.interstitialViewsToday, icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14l-5-5 1.41-1.41L12 14.17l7.59-7.59L21 8l-9 9z"/></svg>, color: colors.blue, gradient: 'rgba(59,130,246,0.12)' },
    { title: 'Banner impressions', value: stats.bannerImpressionsToday, icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14z"/></svg>, color: colors.cyan, gradient: 'rgba(6,182,212,0.12)' },
    { title: 'Taux complétion', value: `${stats.completionRate}%`, icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>, color: colors.violet, gradient: 'rgba(65,105,225,0.12)' },
    { title: 'Utilisateurs uniques', value: stats.uniqueViewersToday, icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>, color: colors.pink, gradient: 'rgba(236,72,153,0.12)' },
    { title: 'Coins distribués', value: stats.totalCoinsDistributed.toLocaleString(), icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>, color: colors.orange, gradient: 'rgba(249,115,22,0.12)' },
    { title: 'XP distribués', value: stats.totalXpDistributed.toLocaleString(), icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>, color: colors.violet, gradient: 'rgba(65,105,225,0.12)' },
  ];

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
      <div style={{ color: '#64748b', fontSize: 14 }}>Chargement...</div>
    </div>
  );

  return (
    <div style={anim.fadeIn}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 28 }}>💰</span> Centre de Contrôle Monétisation
        </h2>
        <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Gérez AdMob et les récompenses en temps réel</p>
      </div>

      {/* Status Bar */}
      <div style={{ ...glass.card, marginBottom: 20, display: 'flex', gap: 24, alignItems: 'center', padding: '16px 24px' }}>
        {[
          { label: 'Annonces', on: adsConfig.adsEnabled },
          { label: 'Rewarded', on: adsConfig.rewardedEnabled },
          { label: 'Interstitial', on: adsConfig.interstitialEnabled },
          { label: 'Banner', on: adsConfig.bannerEnabled },
        ].map(s => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.on ? colors.green : colors.red }} />
            <span style={{ color: '#94a3b8', fontSize: 13, fontWeight: 500 }}>{s.label}</span>
          </div>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: '#64748b', fontSize: 12 }}>Multiplier</span>
          <span className="tag tag-violet">{adsConfig.rewardMultiplier}x</span>
        </div>
      </div>

      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
        {kpis.map((kpi, i) => (
          <KpiCard key={i} {...kpi} delay={i * 0.05} />
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div style={{ ...glass.card, ...anim.slideIn(0.4) }}>
          <div style={glass.glow(colors.violet)} />
          <h3 style={glass.sectionTitle}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill={colors.violet}><path d="M3.5 18.49l6-6.01 4 4L22 6.92l-1.41-1.41-7.09 7.97-4-4L2 16.99z"/></svg>
            Vues par jour
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gRewarded" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.green} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={colors.green} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gInterstitial" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.blue} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={colors.blue} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Area type="monotone" dataKey="rewarded" stroke={colors.green} fill="url(#gRewarded)" strokeWidth={2} name="Rewarded" />
              <Area type="monotone" dataKey="interstitial" stroke={colors.blue} fill="url(#gInterstitial)" strokeWidth={2} name="Interstitial" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div style={{ ...glass.card, ...anim.slideIn(0.5) }}>
          <div style={glass.glow(colors.gold)} />
          <h3 style={glass.sectionTitle}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill={colors.gold}><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>
            Récompenses distribuées
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #1e293b', borderRadius: 10, color: '#f1f5f9' }} />
              <Bar dataKey="rewarded" fill={colors.green} radius={[4, 4, 0, 0]} name="Rewarded" />
              <Bar dataKey="banner" fill={colors.cyan} radius={[4, 4, 0, 0]} name="Banner" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
