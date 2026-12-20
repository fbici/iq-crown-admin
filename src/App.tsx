import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './config/firebase';
import { logger } from './utils/logger';
import { LoginPage } from './pages/login';
import { DashboardPage } from './pages/dashboard';
import { QuestionList } from './pages/questions/list';
import { QuestionsImportExportPage } from './pages/questions/importExport';
import { UserList } from './pages/users/list';
import { CategoryList } from './pages/categories/list';
import { EventsList } from './pages/events/list';
import { AnnouncementsList } from './pages/announcements/list';
import { ProfilePage } from './pages/profile';
import { SettingsPage } from './pages/settings';
import { MonetizationDashboard } from './pages/monetization/dashboard';
import { RewardedPage, InterstitialPage, BannerPage } from './pages/monetization/adConfigPage';
import { RewardsPage } from './pages/monetization/rewards';
import { StatisticsPage } from './pages/monetization/statistics';
import { HistoryPage } from './pages/monetization/history';
import { TestsPage } from './pages/monetization/tests';
import { ContinentalDashboard } from './pages/continental/dashboard';
import { ContinentsPage } from './pages/continental/continents';
import { CountriesPage } from './pages/continental/countries';
import { CountryDetailPage } from './pages/continental/countryDetail';
import { ContinentalCategoriesPage } from './pages/continental/categories';
import { ContinentalQuestionsPage } from './pages/continental/questions';
import { ContinentalStatsPage } from './pages/continental/statistics';
import { ImportExportPage } from './pages/continental/importExport';
import { AuditLogPage } from './pages/continental/auditLog';
import { TournamentDashboard } from './pages/tournaments/dashboard';
import { SeasonsPage } from './pages/tournaments/seasons';
import { TournamentsListPage } from './pages/tournaments/list';
import { CreateTournamentPage } from './pages/tournaments/create';
import { ParticipantsPage } from './pages/tournaments/participants';
import { RankingsPage } from './pages/tournaments/rankings';
import { TournamentRewardsPage } from './pages/tournaments/rewards';
import { TournamentStatsPage } from './pages/tournaments/statistics';
import { TournamentImportExportPage } from './pages/tournaments/importExport';
import { TournamentActivityPage } from './pages/tournaments/activityLog';
import { NotificationsPage } from './pages/notifications/list';
import { GameSessionsPage } from './pages/game_sessions/list';
import { GameConfigPage } from './pages/game_config';
import { AdminsPage } from './pages/admins';
import { PrivacyPolicyPage } from './pages/privacy';
import { AdminProvider } from './context/AdminContext';

// ─── Sidebar ──────────────────────────────────────

const Sidebar: React.FC<{
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onNavigate: () => void;
}> = ({ collapsed, mobileOpen, onToggleCollapse, onNavigate }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const items = [
    { path: '/dashboard', icon: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z', label: 'Tableau de bord' },
    { path: '/users', icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z', label: 'Joueurs' },
    { path: '/questions', icon: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z', label: 'Questions' },
    { path: '/categories', icon: 'M12 2l-5.5 9h11L12 2zm0 3.84L13.93 9h-3.87L12 5.84zM17.5 13c-2.49 0-4.5 2.01-4.5 4.5s2.01 4.5 4.5 4.5 4.5-2.01 4.5-4.5-2.01-4.5-4.5-4.5zm0 7c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5zM3 21.5h8v-8H3v8zm2-6h4v4H5v-4z', label: 'Catégories' },
    { path: '/monetization', icon: 'M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z', label: 'Monétisation' },
    { path: '/continental', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z', label: 'Continental' },
    { path: '/tournaments', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z', label: 'Tournois' },
    { path: '/events', icon: 'M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z', label: 'Événements' },
    { path: '/announcements', icon: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z', label: 'Annonces' },
    { path: '/notifications', icon: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z', label: 'Notifications' },
    { path: '/game-sessions', icon: 'M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H4v-2h7v2zm9-4H4V7h16v2z', label: 'Sessions de jeu' },
    { path: '/game-config', icon: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z', label: 'Configuration du jeu' },
    { path: '/admins', icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z', label: 'Administrateurs' },
  ];

  const monetizationSub = [
    { path: '/monetization', label: 'Vue générale' },
    { path: '/monetization/rewarded', label: 'Rewarded' },
    { path: '/monetization/interstitial', label: 'Interstitial' },
    { path: '/monetization/banner', label: 'Banner' },
    { path: '/monetization/rewards', label: 'Récompenses' },
    { path: '/monetization/stats', label: 'Statistiques' },
    { path: '/monetization/history', label: 'Historique' },
    { path: '/monetization/tests', label: 'Tests' },
  ];

  const continentalSub = [
    { path: '/continental', label: 'Vue générale' },
    { path: '/continental/continents', label: 'Continents' },
    { path: '/continental/countries', label: 'Pays' },
    { path: '/continental/categories', label: 'Catégories' },
    { path: '/continental/questions', label: 'Questions' },
    { path: '/continental/stats', label: 'Statistiques' },
    { path: '/continental/import-export', label: 'Import / Export' },
    { path: '/continental/audit', label: 'Journal d\'audit' },
  ];

  const tournamentsSub = [
    { path: '/tournaments', label: 'Vue générale' },
    { path: '/tournaments/seasons', label: 'Saisons' },
    { path: '/tournaments/list', label: 'Tournois' },
    { path: '/tournaments/create', label: 'Créer un tournoi' },
    { path: '/tournaments/participants', label: 'Participants' },
    { path: '/tournaments/rankings', label: 'Classements' },
    { path: '/tournaments/rewards', label: 'Récompenses' },
    { path: '/tournaments/stats', label: 'Statistiques' },
    { path: '/tournaments/import-export', label: 'Import / Export' },
    { path: '/tournaments/activity', label: 'Journal d\'activité' },
  ];

  const isMonetization = location.pathname.startsWith('/monetization');
  const isContinental = location.pathname.startsWith('/continental');
  const isTournaments = location.pathname.startsWith('/tournaments');

  const go = (path: string) => { navigate(path); onNavigate(); };

  // Groupes du sidebar (affichage sectionné)
  const navGroups = [
    { label: 'Pilotage', paths: ['/dashboard', '/users', '/game-sessions'] },
    { label: 'Contenu', paths: ['/questions', '/categories', '/continental', '/tournaments', '/events', '/announcements', '/notifications'] },
    { label: 'Système', paths: ['/monetization', '/game-config', '/admins'] },
  ];

  return (
    <div className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      {/* Logo + Hamburger */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <img src="/logo.png" alt="IQ" style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }} />
        </div>
        <div className="sidebar-logo-text" style={{ flex: 1 }}>
          <div className="sidebar-title">IQ Crown</div>
          <div className="sidebar-subtitle">STUDIO CONSOLE</div>
        </div>
        {!collapsed && (
          <button className="sidebar-hamburger-btn" onClick={onToggleCollapse} title="Réduire">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>
          </button>
        )}
      </div>

      {/* Hamburger below logo when collapsed */}
      {collapsed && (
        <div className="sidebar-hamburger">
          <button className="sidebar-hamburger-btn" onClick={onToggleCollapse} title="Agrandir">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>
          </button>
        </div>
      )}

      <nav className="sidebar-nav" aria-label="Navigation principale">
        {navGroups.map(group => (
          <React.Fragment key={group.label}>
            <div className="nav-group-label">{group.label}</div>
            {items.filter(i => group.paths.includes(i.path)).map(item => (
              <a
                key={item.path}
                className={`nav-item ${location.pathname === item.path || (item.path === '/monetization' && isMonetization) || (item.path === '/continental' && isContinental) || (item.path === '/tournaments' && isTournaments) ? 'active' : ''}`}
                href={item.path}
                onClick={(event) => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); go(item.path); } }}
                title={collapsed ? item.label : undefined}
              >
                <svg className="icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d={item.icon} />
                </svg>
                {!collapsed && <span>{item.label}</span>}
              </a>
            ))}
          </React.Fragment>
        ))}

        {/* Sub-navs only when expanded */}
        {!collapsed && isMonetization && (
          <div style={{ marginLeft: 12, marginTop: 4, borderLeft: '2px solid rgba(65,105,225,0.2)', paddingLeft: 8 }}>
            {monetizationSub.map(sub => (
              <a key={sub.path} className={`nav-item ${location.pathname === sub.path ? 'active' : ''}`} onClick={() => go(sub.path)} style={{ padding: '7px 10px', fontSize: 12 }}>
                {sub.label}
              </a>
            ))}
          </div>
        )}

        {!collapsed && isContinental && (
          <div style={{ marginLeft: 12, marginTop: 4, borderLeft: '2px solid rgba(65,105,225,0.2)', paddingLeft: 8 }}>
            {continentalSub.map(sub => (
              <a key={sub.path} className={`nav-item ${location.pathname === sub.path ? 'active' : ''}`} onClick={() => go(sub.path)} style={{ padding: '7px 10px', fontSize: 12 }}>
                {sub.label}
              </a>
            ))}
          </div>
        )}

        {!collapsed && isTournaments && (
          <div style={{ marginLeft: 12, marginTop: 4, borderLeft: '2px solid rgba(65,105,225,0.2)', paddingLeft: 8 }}>
            {tournamentsSub.map(sub => (
              <a key={sub.path} className={`nav-item ${location.pathname === sub.path ? 'active' : ''}`} onClick={() => go(sub.path)} style={{ padding: '7px 10px', fontSize: 12 }}>
                {sub.label}
              </a>
            ))}
          </div>
        )}
      </nav>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '4px 8px' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
          {!collapsed && <span style={{ color: '#64748b', fontSize: 11 }}>Console d’administration</span>}
        </div>
      </div>
    </div>
  );
};

// ─── Header ───────────────────────────────────────

const Header: React.FC<{
  theme: string;
  onToggleTheme: () => void;
  onToggleMobile: () => void;
}> = ({ theme, onToggleTheme, onToggleMobile }) => {
  const [user, setUser] = useState<any>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const sectionNames: Record<string, string> = {
    dashboard: 'Tableau de bord', users: 'Joueurs', questions: 'Questions', categories: 'Catégories',
    'game-sessions': 'Sessions de jeu', continental: 'Mode Continental', tournaments: 'Tournois',
    events: 'Événements', announcements: 'Annonces', notifications: 'Notifications',
    monetization: 'Monétisation', 'game-config': 'Configuration du jeu', admins: 'Administrateurs',
    profile: 'Mon profil', settings: 'Paramètres',
  };
  const section = sectionNames[pathname.split('/')[1]] ?? 'Tableau de bord';


  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/questions?search=${encodeURIComponent(search.trim())}`);
      setSearch('');
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', u.uid));
          if (adminDoc.exists()) {
            setUser({
              ...adminDoc.data(),
              uid: u.uid,
              email: u.email,
              photoURL: u.photoURL,
            });
          }
        } catch (e) { logger.error('[Header] Admin doc error:', e); }
      } else {
        setUser(null);
        navigate('/login');
      }
    });
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  // Close menus on outside click
  useEffect(() => {
    const handleClick = () => { setShowMenu(false); setShowNotifs(false); };
    if (showMenu || showNotifs) document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [showMenu, showNotifs]);

  return (
    <div className="header">
      <button className="header-mobile-btn" onClick={onToggleMobile} aria-label="Ouvrir le menu">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>
      </button>
      <nav className="studio-breadcrumb" aria-label="Fil d’Ariane">
        <span>Back-office</span><span aria-hidden="true">/</span><strong aria-current="page">{section}</strong>
      </nav>
      <form onSubmit={handleSearch} className="studio-header-search" role="search">
        <input
          className="header-search"
          placeholder="Rechercher une question…"
          aria-label="Rechercher une question"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </form>

      <div className="header-right">
        {/* Theme toggle */}
        <button className="header-btn" onClick={onToggleTheme} title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}>
          {theme === 'dark' ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1z"/></svg>
          )}
        </button>

        {/* Notifications dropdown */}
        <div style={{ position: 'relative' }}>
          <button className="header-btn" onClick={(e) => { e.stopPropagation(); setShowNotifs(!showNotifs); }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>
          </button>
          {showNotifs && (
            <div className="dropdown" style={{ width: 280 }}>
              <div className="dropdown-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="dropdown-name">Notifications</span>
                <span className="tag tag-blue">0 nouvelles</span>
              </div>
              <div style={{ padding: 24, textAlign: 'center' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="var(--text-muted)" style={{ marginBottom: 8 }}><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Aucune notification</div>
              </div>
            </div>
          )}
        </div>

        {/* Admin name + avatar */}
        {user && (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="header-username">{user.name}</span>
            <div
              className="header-avatar"
              onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
              style={{ cursor: 'pointer' }}
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt="" style={{ width: '100%', height: '100%', borderRadius: 10, objectFit: 'cover' }} />
              ) : (
                user.name?.[0]?.toUpperCase() || '?'
              )}
            </div>

            {/* Dropdown Menu */}
            {showMenu && (
              <div className="dropdown" style={{ width: 220 }}>
                {/* User info */}
                <div className="dropdown-header">
                  <div className="dropdown-name">{user.name}</div>
                  <div className="dropdown-email">{user.email}</div>
                </div>

                {/* Menu items */}
                <div className="dropdown-menu">
                  <button
                    className="nav-item"
                    style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 2 }}
                    onClick={() => { setShowMenu(false); navigate('/profile'); }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                    Mon profil
                  </button>
                  <button
                    className="nav-item"
                    style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 2 }}
                    onClick={() => { setShowMenu(false); navigate('/settings'); }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
                    Paramètres
                  </button>
                  <div className="dropdown-sep" />
                  <button
                    className="nav-item"
                    style={{ width: '100%', justifyContent: 'flex-start', color: '#ef4444' }}
                    onClick={() => { setShowMenu(false); handleLogout(); }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>
                    Déconnexion
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Layout ───────────────────────────────────────

const Layout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => localStorage.getItem('theme') === 'light' ? 'light' : 'dark');

  useEffect(() => {
    document.body.classList.toggle('light', theme === 'light');
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(document.body.classList.contains('light') ? 'light' : 'dark'));
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="main-layout">
      <a className="studio-skip" href="#main-content">Aller au contenu</a>
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        onNavigate={() => setMobileOpen(false)}
      />
      <div className="main-content" style={{ marginLeft: collapsed ? 64 : 240, transition: 'margin-left 0.3s' }}>
        <Header
          theme={theme}
          onToggleTheme={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          onToggleMobile={() => setMobileOpen(o => !o)}
        />
        <main className="main-body" id="main-content">
          <Routes>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/questions" element={<QuestionList />} />
          <Route path="/questions/import-export" element={<QuestionsImportExportPage />} />
            <Route path="/users" element={<UserList />} />
            <Route path="/categories" element={<CategoryList />} />
            <Route path="/monetization" element={<MonetizationDashboard />} />
            <Route path="/monetization/rewarded" element={<RewardedPage />} />
            <Route path="/monetization/interstitial" element={<InterstitialPage />} />
            <Route path="/monetization/banner" element={<BannerPage />} />
            <Route path="/monetization/rewards" element={<RewardsPage />} />
            <Route path="/monetization/stats" element={<StatisticsPage />} />
            <Route path="/monetization/history" element={<HistoryPage />} />
            <Route path="/monetization/tests" element={<TestsPage />} />
            <Route path="/continental" element={<ContinentalDashboard />} />
            <Route path="/continental/continents" element={<ContinentsPage />} />
            <Route path="/continental/countries" element={<CountriesPage />} />
            <Route path="/continental/countries/:countryId" element={<CountryDetailPage />} />
            <Route path="/continental/categories" element={<ContinentalCategoriesPage />} />
            <Route path="/continental/questions" element={<ContinentalQuestionsPage />} />
            <Route path="/continental/stats" element={<ContinentalStatsPage />} />
            <Route path="/continental/import-export" element={<ImportExportPage />} />
            <Route path="/continental/audit" element={<AuditLogPage />} />
            <Route path="/tournaments" element={<TournamentDashboard />} />
            <Route path="/tournaments/seasons" element={<SeasonsPage />} />
            <Route path="/tournaments/list" element={<TournamentsListPage />} />
            <Route path="/tournaments/create" element={<CreateTournamentPage />} />
            <Route path="/tournaments/participants" element={<ParticipantsPage />} />
            <Route path="/tournaments/rankings" element={<RankingsPage />} />
            <Route path="/tournaments/rewards" element={<TournamentRewardsPage />} />
            <Route path="/tournaments/stats" element={<TournamentStatsPage />} />
            <Route path="/tournaments/import-export" element={<TournamentImportExportPage />} />
            <Route path="/tournaments/activity" element={<TournamentActivityPage />} />
            <Route path="/events" element={<EventsList />} />
            <Route path="/announcements" element={<AnnouncementsList />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/game-sessions" element={<GameSessionsPage />} />
          <Route path="/game-config" element={<GameConfigPage />} />
          <Route path="/admins" element={<AdminsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/dashboard" />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

// ─── Auth Guard + RBAC ─────────────────────────────

// Protected routes that require super_admin role
const SUPER_ADMIN_ROUTES = ['/settings', '/monetization/rewards', '/game-config', '/admins'];

const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [adminRole, setAdminRole] = useState('');
  const [adminPerms, setAdminPerms] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        signOut(auth);
        navigate('/login');
      }, SESSION_TIMEOUT);
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(e => document.addEventListener(e, resetTimer));

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setAuthed(false);
        setLoading(false);
        return;
      }
      try {
        const adminDoc = await getDoc(doc(db, 'admins', u.uid));
        if (adminDoc.exists()) {
          const data = adminDoc.data();
          setAuthed(true);
          setAdminRole(data.role || 'admin');
          setAdminPerms(data.permissions || {});
          resetTimer();
        } else {
          setAuthed(false);
        }
      } catch (e) {
        setAuthed(false);
      }
      setLoading(false);
    });
    return () => {
      unsub();
      clearTimeout(timeoutId);
      events.forEach(e => document.removeEventListener(e, resetTimer));
    };
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0a0a12' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 64, height: 64, borderRadius: 16, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #4169e1, #2b4bc9)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(65,105,225,0.3)',
          }}>
            <img src="/logo.png" alt="IQ" style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover' }} />
          </div>
          <div style={{ color: '#64748b', fontSize: 14 }}>Chargement...</div>
        </div>
      </div>
    );
  }

  if (!authed) return <Navigate to="/login" replace />;

  // RBAC: check if current route requires super_admin
  const needsSuperAdmin = SUPER_ADMIN_ROUTES.some(r => location.pathname.startsWith(r));
  if (needsSuperAdmin && adminRole !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// ─── App ──────────────────────────────────────────

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Pages publiques (hors auth) — URL à donner à Google Play */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/*" element={<AuthGuard><AdminProvider><Layout /></AdminProvider></AuthGuard>} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
