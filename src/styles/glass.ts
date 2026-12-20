/** Styles glass partagés pour Continental & Tournaments */

export const glass = {
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 14,
    padding: 20,
    position: 'relative' as const,
    overflow: 'hidden' as const,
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
  slideIn: (delay: number) => ({
    animation: `slideUp 0.4s ease ${delay}s both`,
  }),
};
