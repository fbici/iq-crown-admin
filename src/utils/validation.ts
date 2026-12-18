// ─── Input Validation & Sanitization ─────────────────

const MAX_LENGTHS = {
  name: 100,
  title: 200,
  description: 2000,
  text: 5000,
  email: 254,
  url: 2048,
  category: 100,
};

export function sanitizeText(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .trim();
}

export function validateLength(value: string, field: keyof typeof MAX_LENGTHS, maxOverride?: number): string | null {
  const max = maxOverride || MAX_LENGTHS[field] || 500;
  if (value.length > max) return `${field} ne doit pas dépasser ${max} caractères`;
  return null;
}

export function validateRequired(value: string, field: string): string | null {
  if (!value || !value.trim()) return `${field} est requis`;
  return null;
}

export function validateEmail(email: string): string | null {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) return 'Email invalide';
  if (email.length > MAX_LENGTHS.email) return 'Email trop long';
  return null;
}

export function validateUrl(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (!['http:', 'https:'].includes(u.protocol)) return 'URL doit commencer par http:// ou https://';
    if (url.length > MAX_LENGTHS.url) return 'URL trop longue';
    return null;
  } catch {
    return 'URL invalide';
  }
}

export function validateNumber(value: number, min: number, max: number, field: string): string | null {
  if (isNaN(value) || value < min || value > max) return `${field} doit être entre ${min} et ${max}`;
  return null;
}

export function validateDate(dateStr: string, field: string): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return `${field} est une date invalide`;
  return null;
}

export function validateForm(rules: { value: string; field: string; validator: (v: string) => string | null }[]): string[] {
  const errors: string[] = [];
  for (const rule of rules) {
    const err = rule.validator(rule.value);
    if (err) errors.push(err);
  }
  return errors;
}

// XSS-safe: strip any HTML tags
export function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, '');
}

// Parse CSV properly handling quoted fields with commas inside
export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCsv(content: string): Record<string, string>[] {
  const lines = content.split('\n').filter(l => l.trim());
  if (lines.length === 0) return [];
  const headers = parseCsvLine(lines[0]).map(h => h.replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const vals = parseCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => { obj[h] = (vals[i] || '').replace(/^"|"$/g, ''); });
    return obj;
  });
}
