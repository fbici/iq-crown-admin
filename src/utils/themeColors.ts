/**
 * Theme-aware color helpers for components that can't use CSS variables
 * (e.g., Recharts SVG attributes, dynamic inline styles).
 */

export function getThemeColors(isLight: boolean) {
  return {
    // Backgrounds
    bgPrimary: isLight ? '#f1f5f9' : '#0a0a12',
    bgSecondary: isLight ? '#ffffff' : '#12121e',
    bgCard: isLight ? '#ffffff' : '#16162a',
    bgInput: isLight ? '#f1f5f9' : '#14142a',
    bgHover: isLight ? '#f8fafc' : '#1a1a2e',

    // Borders
    border: isLight ? '#e2e8f0' : '#1e293b',
    borderFocus: '#4169e1',

    // Text
    textPrimary: isLight ? '#0f172a' : '#f1f5f9',
    textSecondary: isLight ? '#475569' : '#94a3b8',
    textMuted: isLight ? '#94a3b8' : '#475569',

    // Chart colors (same in both themes)
    violet: '#4169e1',
    green: '#10b981',
    blue: '#3b82f6',
    gold: '#ffd700',
    red: '#ef4444',
    orange: '#f97316',
    cyan: '#06b6d4',
    pink: '#ec4899',
  };
}

/** Recharts CartesianGrid stroke */
export function gridStroke(isLight: boolean) {
  return isLight ? '#e2e8f0' : '#1e293b';
}

/** Recharts axis stroke */
export function axisStroke(isLight: boolean) {
  return isLight ? '#94a3b8' : '#475569';
}

/** Recharts tooltip style */
export function tooltipStyle(isLight: boolean) {
  return {
    background: isLight ? '#ffffff' : '#1a1a2e',
    border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`,
    borderRadius: 8,
    color: isLight ? '#0f172a' : '#f1f5f9',
  };
}

/** KPI / stat card */
export function statCardStyle(isLight: boolean) {
  return {
    background: isLight ? '#ffffff' : 'rgba(22,22,42,0.8)',
    border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(65,105,225,0.15)'}`,
  };
}
