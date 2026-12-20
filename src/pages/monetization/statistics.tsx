import { ChartColumn } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { glass, colors, anim } from './styles';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';

export const StatisticsPage: React.FC = () => {
  const [chartData, setChartData] = useState<any[]>([]);
  const [typeBreakdown, setTypeBreakdown] = useState<any[]>([]);
  const [rewardBreakdown, setRewardBreakdown] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    try {
      const logsSnap = await getDocs(collection(db, 'ad_reward_logs'));
      const days: Record<string, { rewarded: number; interstitial: number; banner: number }> = {};
      const types: Record<string, number> = { rewarded: 0, interstitial: 0, banner: 0 };
      const rewards: Record<string, number> = { coins: 0, xp: 0, time: 0, joker: 0, chest: 0, reroll: 0 };

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days[d.toLocaleDateString('fr', { weekday: 'short' })] = { rewarded: 0, interstitial: 0, banner: 0 };
      }

      logsSnap.docs.forEach(d => {
        const log = d.data();
        const ts = log.timestamp?.toDate?.() || new Date(log.timestamp);
        const key = ts.toLocaleDateString('fr', { weekday: 'short' });
        if (days[key]) {
          days[key][log.adType as keyof typeof days[string]]++;
        }
        types[log.adType] = (types[log.adType] || 0) + 1;
        rewards[log.rewardType] = (rewards[log.rewardType] || 0) + (log.rewardAmount || 0);
      });

      setChartData(Object.entries(days).map(([name, data]) => ({ name, ...data })));
      setTypeBreakdown(Object.entries(types).map(([name, value]) => ({ name, value })));
      setRewardBreakdown(Object.entries(rewards).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value })));
    } catch (e) { /* stats unavailable */ }
    setLoading(false);
  };

  const pieColors = [colors.green, colors.blue, colors.cyan, colors.gold, colors.violet, colors.pink, colors.orange];

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
      <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Chargement...</div>
    </div>
  );

  return (
    <div style={anim.fadeIn}>
      <div style={{ marginBottom: 28 }}>
        <h2 className="page-title studio-subpage-title"><ChartColumn className="template-section-icon" size={24} aria-hidden="true" /> Statistiques
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Analyse des publicités et récompenses</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Rewarded + Interstitial par jour */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...anim.slideIn(0.1) }}>
          <div className="studio-subpage-glow" style={glass.glow(colors.violet)} />
          <h3 style={glass.sectionTitle}>Vues par jour</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.green} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={colors.green} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gI" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.blue} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={colors.blue} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
              <Area type="monotone" dataKey="rewarded" stroke={colors.green} fill="url(#gR)" strokeWidth={2} name="Rewarded" />
              <Area type="monotone" dataKey="interstitial" stroke={colors.blue} fill="url(#gI)" strokeWidth={2} name="Interstitial" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Banner impressions */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...anim.slideIn(0.2) }}>
          <div className="studio-subpage-glow" style={glass.glow(colors.cyan)} />
          <h3 style={glass.sectionTitle}>Banner impressions</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
              <Bar dataKey="banner" fill={colors.cyan} radius={[6, 6, 0, 0]} name="Banners" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Type breakdown pie */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...anim.slideIn(0.3) }}>
          <div className="studio-subpage-glow" style={glass.glow(colors.gold)} />
          <h3 style={glass.sectionTitle}>Répartition par type</h3>
          {typeBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={typeBreakdown} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" paddingAngle={4}>
                  {typeBreakdown.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
                <Legend formatter={(value) => <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucune donnée</div>
          )}
        </div>

        {/* Reward breakdown */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...anim.slideIn(0.4) }}>
          <div className="studio-subpage-glow" style={glass.glow(colors.green)} />
          <h3 style={glass.sectionTitle}>Récompenses distribuées</h3>
          {rewardBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={rewardBreakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#475569" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#475569" fontSize={11} width={80} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)' }} />
                <Bar dataKey="value" fill={colors.green} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Aucune donnée</div>
          )}
        </div>
      </div>
    </div>
  );
};
