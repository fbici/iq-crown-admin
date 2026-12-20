/** Firestore stores dates as timestamps on some records and ISO strings on others. */
export function parseFirestoreDate(value: unknown): Date | null {
  let date: unknown = value;
  if (typeof value === 'string' && value.trim()) date = new Date(value);
  else if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') date = value.toDate();
  return date instanceof Date && Number.isFinite(date.getTime()) ? date : null;
}

export function formatFirestorePeriod(start: unknown, end: unknown): string {
  const format = (value: unknown) => parseFirestoreDate(value)?.toLocaleDateString('fr') ?? '—';
  return `${format(start)} → ${format(end)}`;
}

export function toDatetimeLocal(value: unknown): string {
  const date = parseFirestoreDate(value);
  if (!date) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
