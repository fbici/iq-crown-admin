import { BarChart3, CircleDollarSign, CirclePlay, Coins, LineChart, Monitor, PanelsTopLeft, RefreshCw, Sparkles, Target, Users } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDocs, onSnapshot } from 'firebase/firestore';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '../../config/firebase';
import { parseFirestoreDate } from '../../utils/firestoreDates';
import { logger } from '../../utils/logger';
import type { IAdsConfig } from '../../interfaces';

const defaultAds: IAdsConfig = { adsEnabled: true, rewardedEnabled: true, interstitialEnabled: true, bannerEnabled: true, rewardMultiplier: 1, interstitialFrequency: 3, rewardedCooldown: 30, bannerRefresh: 30, maxRewardPerDay: 10 };

interface AdLog { date: Date; kind: string; uid: string; coins: number; xp: number }
const localDay = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
const number = (value: number) => value.toLocaleString('fr');
const chartStyle = { background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 8 };

function buildSeries(logs: AdLog[], days: number) {
  const now = new Date();
  const buckets = new Map(Array.from({ length: days }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1 + index);
    return [localDay(date), { name: date.toLocaleDateString('fr', { day: '2-digit', month: '2-digit' }), views: 0, coins: 0, xp: 0 }];
  }));
  logs.forEach(log => {
    const row = buckets.get(localDay(log.date));
    if (!row) return;
    row.views++;
    row.coins += log.coins;
    row.xp += log.xp;
  });
  return [...buckets.values()];
}

export const MonetizationDashboard: React.FC = () => {
  const [config, setConfig] = useState<typeof defaultAds | null>(null);
  const [logs, setLogs] = useState<AdLog[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [revision, setRevision] = useState(0);
  const [viewDays, setViewDays] = useState(7);
  const [rewardDays, setRewardDays] = useState(7);

  useEffect(() => onSnapshot(doc(db, 'game_config', 'ads'), snap => {
    setConfig(snap.exists() ? { ...defaultAds, ...snap.data() } : null);
  }, error => { logger.error(error); setConfig(null); }), []);
  useEffect(() => {
    let active = true;
    setStatus('loading');
    getDocs(collection(db, 'ad_reward_logs')).then(snapshot => {
      if (!active) return;
      setLogs(snapshot.docs.flatMap(doc => {
        const data = doc.data();
        const date = parseFirestoreDate(data.timestamp);
        if (!date) return [];
        const amount = typeof data.rewardAmount === 'number' && Number.isFinite(data.rewardAmount) ? data.rewardAmount : 0;
        return [{ date, kind: data.adType, uid: typeof data.uid === 'string' ? data.uid : '',
          coins: data.rewardType === 'coins' ? amount : 0, xp: data.rewardType === 'xp' ? amount : 0 }];
      }));
      setStatus('ready');
    }).catch(error => { if (active) { logger.error(error); setStatus('error'); } });
    return () => { active = false; };
  }, [revision]);

  const views = useMemo(() => buildSeries(logs, viewDays), [logs, viewDays]);
  const rewards = useMemo(() => buildSeries(logs, rewardDays), [logs, rewardDays]);
  const today = logs.filter(log => localDay(log.date) === localDay(new Date()));
  const kpis = [
    { title: 'Revenus AdMob', value: '—', detail: 'Non connectés', icon: CircleDollarSign, color: '#efb859' },
    { title: 'Vues récompensées', value: number(today.filter(log => log.kind === 'rewarded').length), detail: 'Aujourd’hui', icon: CirclePlay, color: '#48d7a3' },
    { title: 'Vues interstitielles', value: number(today.filter(log => log.kind === 'interstitial').length), detail: 'Aujourd’hui', icon: PanelsTopLeft, color: '#929aff' },
    { title: 'Impressions bannière', value: number(today.filter(log => log.kind === 'banner').length), detail: 'Aujourd’hui', icon: Monitor, color: '#62cbe6' },
    { title: 'Taux de complétion', value: '—', detail: 'Non mesuré', icon: Target, color: '#929aff' },
    { title: 'Utilisateurs uniques', value: number(new Set(today.map(log => log.uid).filter(Boolean)).size), detail: 'Aujourd’hui', icon: Users, color: '#f67c94' },
    { title: 'Coins distribués', value: number(logs.reduce((sum, log) => sum + log.coins, 0)), detail: 'Total journalisé', icon: Coins, color: '#efb859' },
    { title: 'XP distribués', value: number(logs.reduce((sum, log) => sum + log.xp, 0)), detail: 'Total journalisé', icon: Sparkles, color: '#929aff' },
  ];
  const period = (label: string, days: number, select: (day: number) => void) => <div className="template-periods" role="group" aria-label={label}>
    {[7, 30].map(day => <button key={day} aria-pressed={day === days} onClick={() => select(day)}>{day}j</button>)}
  </div>;

  return <div className="template-monetization">
    <div className="page-header"><div><h1 className="page-title"><CircleDollarSign className="template-section-icon" size={28} /> Centre de contrôle monétisation</h1><p className="page-subtitle">Publicités et récompenses enregistrées</p></div><button className="btn btn-secondary" disabled={status === 'loading'} onClick={() => setRevision(value => value + 1)}><RefreshCw size={16} /> Actualiser</button></div>
    <div className="panel template-ad-status">
      {config ? <>{[
        ['Annonces', config.adsEnabled], ['Récompensées', config.rewardedEnabled], ['Interstitielles', config.interstitialEnabled], ['Bannières', config.bannerEnabled],
      ].map(([label, on]) => <span key={String(label)}><i data-on={Boolean(on)} /> {label}<span className="template-ad-status-label">{on ? 'Actives' : 'Inactives'}</span></span>)}
        <span className="template-ad-multiplier">Multiplicateur <b className="tag tag-violet">{config.rewardMultiplier}×</b></span></> : <span>Configuration publicitaire non disponible</span>}
    </div>
    {status !== 'ready' ? <div className="panel studio-data-state" role={status === 'error' ? 'alert' : 'status'}>{status === 'error' ? 'Impossible de charger les statistiques de monétisation.' : 'Chargement des statistiques…'}</div> : <>
      <div className="template-money-kpis">{kpis.map(({ title, value, detail, icon: Icon, color }) => <div className="panel template-money-kpi" key={title}>
        <span className="template-money-icon" style={{ color, background: `${color}26` }}><Icon size={21} /></span><div><span>{title}</span><strong>{value}</strong><small>{detail}</small></div>
      </div>)}</div>
      <div className="studio-grid">
        <section className="panel template-chart-panel"><div className="template-chart-title"><h3><LineChart size={18} /> Vues par jour</h3>{period('Période des vues', viewDays, setViewDays)}</div>
          <ResponsiveContainer width="100%" height={220}><AreaChart data={views}><defs><linearGradient id="ad-views-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#40d4ae" stopOpacity={0.48} /><stop offset="100%" stopColor="#40d4ae" stopOpacity={0.04} /></linearGradient></defs><CartesianGrid stroke="var(--border)" /><XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} /><YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={11} /><Tooltip contentStyle={chartStyle} /><Area isAnimationActive={false} type="monotone" dataKey="views" stroke="#40d4ae" strokeWidth={2} fill="url(#ad-views-fill)" name="Vues enregistrées" /></AreaChart></ResponsiveContainer>
        </section>
        <section className="panel template-chart-panel"><div className="template-chart-title"><h3><BarChart3 size={18} /> Récompenses distribuées</h3>{period('Période des récompenses', rewardDays, setRewardDays)}</div>
          <ResponsiveContainer width="100%" height={220}><BarChart data={rewards}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} /><YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={11} /><Tooltip contentStyle={chartStyle} /><Legend /><Bar isAnimationActive={false} dataKey="coins" fill="#efae3f" radius={[5, 5, 0, 0]} name="Coins" /><Bar isAnimationActive={false} dataKey="xp" fill="#7978f0" radius={[5, 5, 0, 0]} name="XP" /></BarChart></ResponsiveContainer>
        </section>
      </div>
    </>}
  </div>;
};
