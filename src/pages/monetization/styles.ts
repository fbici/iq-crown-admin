// ─── Monetization Glassmorphism Design System ─────

export const glass = {
  card: {
    background: 'rgba(22, 22, 42, 0.8)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(65, 105, 225, 0.15)',
    borderRadius: 20,
    padding: 24,
    transition: 'all 0.3s ease',
    position: 'relative' as const,
    overflow: 'hidden' as const,
  },
  cardHover: {
    boxShadow: '0 8px 32px rgba(65, 105, 225, 0.15), inset 0 1px 0 rgba(255,255,255,0.05)',
    border: '1px solid rgba(65, 105, 225, 0.3)',
  },
  glow: (color: string) => ({
    position: 'absolute' as const,
    top: -40,
    right: -40,
    width: 120,
    height: 120,
    borderRadius: '50%',
    background: `radial-gradient(circle, ${color}20, transparent 70%)`,
    pointerEvents: 'none' as const,
  }),
  statValue: {
    fontSize: 32,
    fontWeight: 800,
    letterSpacing: '-1px',
    lineHeight: 1,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: 600,
    color: '#64748b',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: '#f1f5f9',
    marginBottom: 16,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  tab: (active: boolean) => ({
    padding: '10px 20px',
    borderRadius: 12,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    border: `1px solid ${active ? 'rgba(65, 105, 225, 0.4)' : 'transparent'}`,
    background: active ? 'rgba(65, 105, 225, 0.12)' : 'transparent',
    color: active ? '#4169e1' : '#64748b',
    transition: 'all 0.2s',
  }),
  toggle: (on: boolean) => ({
    width: 48,
    height: 26,
    borderRadius: 13,
    background: on ? 'linear-gradient(135deg, #4169e1, #2b4bc9)' : '#1e293b',
    border: 'none',
    cursor: 'pointer',
    position: 'relative' as const,
    transition: 'all 0.3s',
    boxShadow: on ? '0 4px 12px rgba(65, 105, 225, 0.4)' : 'none',
  }),
  toggleDot: (on: boolean) => ({
    width: 20,
    height: 20,
    borderRadius: '50%',
    background: 'white',
    position: 'absolute' as const,
    top: 3,
    left: on ? 25 : 3,
    transition: 'all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
  }),
  grid: (cols: number) => ({
    display: 'grid',
    gridTemplateColumns: `repeat(auto-fill, minmax(${280 / cols}px, 1fr))`,
    gap: 16,
  }),
};

export const colors = {
  violet: '#4169e1',
  gold: '#ffd700',
  green: '#10b981',
  red: '#ef4444',
  blue: '#3b82f6',
  cyan: '#06b6d4',
  orange: '#f97316',
  pink: '#ec4899',
};

export const anim = {
  fadeIn: { animation: 'fadeIn 0.3s ease' },
  slideUp: { animation: 'slideUp 0.4s ease' },
  slideIn: (delay: number) => ({
    animation: `slideUp 0.4s ease ${delay}s both`,
  }),
};
