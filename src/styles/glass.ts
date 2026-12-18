/** Styles glass partagés pour Continental & Tournaments */

export const glass = {
  card: {
    background: 'rgba(22,22,42,0.8)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(65,105,225,0.15)',
    borderRadius: 20,
    padding: 24,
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
