import React, { useEffect, useState } from 'react';
import { logger } from '../utils/logger';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Link } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';

// ─── SVG Icons ────────────────────────────────────────

export const Icons = {
  dashboard: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>,
  users: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>,
  questions: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"/></svg>,
  categories: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l-5.5 9h11L12 2zm0 3.84L13.93 9h-3.87L12 5.84zM17.5 13c-2.49 0-4.5 2.01-4.5 4.5s2.01 4.5 4.5 4.5 4.5-2.01 4.5-4.5-2.01-4.5-4.5-4.5zm0 7c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5zM3 21.5h8v-8H3v8zm2-6h4v4H5v-4z"/></svg>,
  events: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"/></svg>,
  announcements: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"/></svg>,
  settings: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>,
  notification: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>,
  search: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>,
  eye: <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>,
  edit: <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>,
  delete: <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>,
  copy: <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>,
  globe: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>,
  flag: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z"/></svg>,
  chevronRight: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>,
  chevronDown: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>,
  close: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>,
  check: <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>,
  add: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>,
  filter: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z"/></svg>,
  download: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>,
  upload: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/></svg>,
  logout: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>,
  people: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>,
  quiz: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"/></svg>,
  category: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l-5.5 9h11L12 2zm0 3.84L13.93 9h-3.87L12 5.84zM17.5 13c-2.49 0-4.5 2.01-4.5 4.5s2.01 4.5 4.5 4.5 4.5-2.01 4.5-4.5-2.01-4.5-4.5-4.5zm0 7c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5zM3 21.5h8v-8H3v8zm2-6h4v4H5v-4z"/></svg>,
  event: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"/></svg>,
  campaign: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"/></svg>,
  star: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>,
  trending: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/></svg>,
  schedule: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>,
};

// ─── Helpers ─────────────────────────────────────

function getDateFromFirestore(value: any): Date | null {
  if (!value) return null;
  if (value?.toDate) return value.toDate();
  if (typeof value === 'string') {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

// ─── Dashboard Page ────────────────────────────────────

export const DashboardPage: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';
  const [stats, setStats] = useState({
    users: 0, questions: 0, categories: 0, events: 0, announcements: 0,
    activeEvents: 0, activeAnnouncements: 0,
  });
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState<{ registrations: any[]; questions: any[] }>({ registrations: [], questions: [] });

  useEffect(() => {
    (async () => {
      try {
        const [u, q, c, e, a] = await Promise.all([
          getDocs(collection(db, 'users')).catch(() => ({ size: 0, docs: [] })),
          getDocs(collection(db, 'questions')).catch(() => ({ size: 0, docs: [] })),
          getDocs(collection(db, 'categories')).catch(() => ({ size: 0, docs: [] })),
          getDocs(collection(db, 'events')).catch(() => ({ size: 0, docs: [] })),
          getDocs(collection(db, 'announcements')).catch(() => ({ size: 0, docs: [] })),
        ]);

        let activeEvents = 0;
        let activeAnnouncements = 0;
        const now = new Date();
        e.docs.forEach(doc => {
          const d = doc.data();
          if (d.enabled && d.startDate && d.endDate) {
            const start = new Date(d.startDate);
            const end = new Date(d.endDate);
            if (now >= start && now <= end) activeEvents++;
          }
        });
        a.docs.forEach(doc => {
          const d = doc.data();
          if (d.enabled && d.startDate && d.endDate) {
            const start = new Date(d.startDate);
            const end = new Date(d.endDate);
            if (now >= start && now <= end) activeAnnouncements++;
          }
        });

        setStats({
          users: u.size, questions: q.size, categories: c.size,
          events: e.size, announcements: a.size,
          activeEvents, activeAnnouncements,
        });
      } catch (e) { logger.error('[Dashboard]', e); }
      setLoading(false);
    })();

    const regUnsub = onSnapshot(collection(db, 'users'), (snap) => {
      const now = new Date();
      const dayStart = new Date(now);
      dayStart.setDate(dayStart.getDate() - 6);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 7);

      const data: { name: string; value: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(dayStart);
        d.setDate(d.getDate() + i);
        const nextD = new Date(d);
        nextD.setDate(nextD.getDate() + 1);

        let count = 0;
        snap.docs.forEach(doc => {
          const ts = getDateFromFirestore(doc.data().createdAt);
          if (ts && ts >= d && ts < nextD) count++;
        });
        data.push({ name: d.toLocaleDateString('fr', { weekday: 'short' }), value: count });
      }
      setChartData(prev => ({ ...prev, registrations: data }));
    }, (err) => logger.error('[Dashboard users]', err));

    const qUnsub = onSnapshot(collection(db, 'questions'), (snap) => {
      const now = new Date();
      const dayStart = new Date(now);
      dayStart.setDate(dayStart.getDate() - 6);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 7);

      const data: { name: string; value: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(dayStart);
        d.setDate(d.getDate() + i);
        const nextD = new Date(d);
        nextD.setDate(nextD.getDate() + 1);

        let count = 0;
        snap.docs.forEach(doc => {
          const ts = getDateFromFirestore(doc.data().createdAt);
          if (ts && ts >= d && ts < nextD) count++;
        });
        data.push({ name: d.toLocaleDateString('fr', { weekday: 'short' }), value: count });
      }
      setChartData(prev => ({ ...prev, questions: data }));
    }, (err) => logger.error('[Dashboard questions]', err));

    return () => {
      regUnsub();
      qUnsub();
    };
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
      <div style={{ textAlign: 'center', color: isLight ? '#94a3b8' : '#64748b' }}>Chargement...</div>
    </div>
  );

  const kpiCards = [
    { title: 'Joueurs', value: stats.users, icon: Icons.people, color: '#4169e1', gradient: 'rgba(65,105,225,0.12)' },
    { title: 'Questions', value: stats.questions, icon: Icons.quiz, color: '#10b981', gradient: 'rgba(16,185,129,0.12)' },
    { title: 'Catégories', value: stats.categories, icon: Icons.category, color: '#3b82f6', gradient: 'rgba(59,130,246,0.12)' },
    { title: 'Événements', value: stats.events, icon: Icons.event, color: '#ffd700', gradient: 'rgba(255,215,0,0.12)' },
    { title: 'Annonces', value: stats.announcements, icon: Icons.campaign, color: '#ef4444', gradient: 'rgba(239,68,68,0.12)' },
  ];

  return (
    <div>
      <section className="studio-hero" aria-labelledby="studio-title">
        <div className="studio-hero-content">
          <span className="studio-eyebrow">IQ CROWN STUDIO / PILOTAGE</span>
          <h1 id="studio-title">Vue d’ensemble</h1>
          <p>Suivez l’activité du jeu et retrouvez vos outils de gestion.</p>
          <div className="page-actions">
            <Link className="btn btn-primary" to="/questions">Banque de questions <span aria-hidden="true">↗</span></Link>
            <Link className="btn studio-hero-secondary" to="/users">Joueurs</Link>
          </div>
        </div>
      </section>
      <div className="studio-section-label"><h2>Indicateurs clés</h2><span>IQ Crown</span></div>

      {/* KPI Cards */}
      <div className="stat-grid">
        {kpiCards.map((c, i) => (
          <div key={i} className="stat-card" style={{ animation: `slideUp 0.3s ease ${i * 0.05}s both` }}>
            <div className="stat-card-header">
              <div className="stat-card-icon" style={{ background: c.gradient, color: c.color }}>{c.icon}</div>
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{c.title}</span>
            </div>
            <div className="stat-card-value">{c.value.toLocaleString('fr')}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="studio-grid">
        <div className="panel" style={{ padding: 20 }}>
          <h3 className="panel-title">Évolution des Inscriptions</h3>
          <p className="panel-subtitle" style={{ marginBottom: 16 }}>7 derniers jours</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData.registrations}>
              <defs>
                <linearGradient id="colorReg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4169e1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#4169e1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#1e293b'} />
              <XAxis dataKey="name" stroke={isLight ? '#94a3b8' : '#475569'} fontSize={11} />
              <YAxis stroke={isLight ? '#94a3b8' : '#475569'} fontSize={11} />
              <Tooltip contentStyle={{ background: isLight ? '#ffffff' : '#1a1a2e', border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, borderRadius: 8, color: isLight ? '#0f172a' : '#f1f5f9' }} />
              <Area type="monotone" dataKey="value" stroke="#4169e1" fillOpacity={1} fill="url(#colorReg)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <h3 className="panel-title">Évolution des Questions</h3>
          <p className="panel-subtitle" style={{ marginBottom: 16 }}>7 derniers jours</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData.questions}>
              <defs>
                <linearGradient id="colorGame" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#1e293b'} />
              <XAxis dataKey="name" stroke={isLight ? '#94a3b8' : '#475569'} fontSize={11} />
              <YAxis stroke={isLight ? '#94a3b8' : '#475569'} fontSize={11} />
              <Tooltip contentStyle={{ background: isLight ? '#ffffff' : '#1a1a2e', border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, borderRadius: 8, color: isLight ? '#0f172a' : '#f1f5f9' }} />
              <Area type="monotone" dataKey="value" stroke="#10b981" fillOpacity={1} fill="url(#colorGame)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="studio-grid">
        {/* Stats Summary */}
        <div className="panel" style={{ padding: 24 }}>
          <h3 className="panel-title" style={{ marginBottom: 16 }}>Aperçu rapide</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>Questions/Joueur</div>
              <div style={{ color: '#4169e1', fontSize: 22, fontWeight: 700 }}>
                {stats.users ? Math.round(stats.questions / stats.users) : 0}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>Événements actifs</div>
              <div style={{ color: '#ffd700', fontSize: 22, fontWeight: 700 }}>{stats.activeEvents}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>Annonces actives</div>
              <div style={{ color: '#ef4444', fontSize: 22, fontWeight: 700 }}>{stats.activeAnnouncements}</div>
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="panel" style={{ padding: 24 }}>
          <h3 className="panel-title" style={{ marginBottom: 16 }}>Services de la console</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'Interface', status: 'Back-office Web', color: '#687bff' },
              { label: 'Base de données', status: 'Firestore', color: '#3b82f6' },
              { label: 'Auth', status: 'Firebase Auth', color: '#4169e1' },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{s.label}</span>
                <span className="tag" style={{ background: `${s.color}18`, color: s.color }}>{s.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper: generate chart data
