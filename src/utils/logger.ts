export const logger = {
  error: (...args: any[]) => {
    if (import.meta.env.DEV) console.error('[IQ Crown]', ...args);
  },
  warn: (...args: any[]) => {
    if (import.meta.env.DEV) console.warn('[IQ Crown]', ...args);
  },
  log: (...args: any[]) => {
    if (import.meta.env.DEV) console.log('[IQ Crown]', ...args);
  },
};
