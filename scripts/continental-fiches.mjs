#!/usr/bin/env node
import { existsSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ADDITIONS_DIR, references } from './continental-additions.mjs';

export const STANDARD_THEMES = [
  ['histoire', 'Histoire'], ['culture', 'Culture'], ['gastronomie', 'Gastronomie'], ['sport', 'Sport'],
  ['personnalites', 'Personnalités'], ['musique', 'Musique'], ['nature', 'Nature'], ['geographie', 'Géographie'],
];

const THEME_OVERRIDES = {
  iceland: { nature: ['volcans', 'Volcans'] },
  bahrain: { nature: ['perles', 'Perles'] },
  maldives: { nature: ['atolls', 'Atolls'] },
  kiribati: { nature: ['atolls', 'Atolls'] },
  marshall_islands: { nature: ['atolls', 'Atolls'] },
  tuvalu: { nature: ['atolls', 'Atolls'] },
  kazakhstan: { nature: ['steppe', 'Steppe'] },
  kyrgyzstan: { nature: ['montagnes', 'Montagnes'] },
};

const THEME_COLORS = {
  histoire: 0xffe53935, culture: 0xff795548, gastronomie: 0xffff8f00, sport: 0xff1e88e5,
  personnalites: 0xff00bcd4, musique: 0xff9c27b0, nature: 0xff2e7d32, geographie: 0xff4caf50,
  volcans: 0xffff8f00, perles: 0xff00bcd4, atolls: 0xff00bcd4, steppe: 0xff795548, montagnes: 0xff2e7d32,
};

const COUNTRY_COLORS = [
  0xffe53935, 0xffff8f00, 0xff1e88e5, 0xff4caf50, 0xff9c27b0,
  0xff00bcd4, 0xffffd700, 0xff2e7d32, 0xffb0bec5,
];

const colorFor = countryId => COUNTRY_COLORS[[...countryId].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % COUNTRY_COLORS.length];

export const flagEmojiOf = code => String.fromCodePoint(...Array.from(code, letter => 0x1f1e6 + letter.charCodeAt(0) - 65));

const nameOf = code => new Intl.DisplayNames(['fr'], { type: 'region' }).of(code);

export function buildFiche(row) {
  const countryId = row.id;
  const name = nameOf(row.code);
  const themes = STANDARD_THEMES.map(([key, label]) => THEME_OVERRIDES[countryId]?.[key] ?? [key, label]);
  const categories = themes.map(([key, label], order) => ({
    id: `${countryId}_${key}`,
    name: label,
    description: `${label} · ${name}`,
    color: THEME_COLORS[key],
    icon: '',
    order,
    enabled: true,
    countryIds: [countryId],
  }));
  return {
    countryId,
    continentId: row.continentId,
    status: 'fiche',
    country: {
      id: countryId,
      name,
      countryCode: row.code,
      continentId: row.continentId,
      capital: row.capital || null,
      enabled: true,
      flagEmoji: flagEmojiOf(row.code),
      color: colorFor(countryId),
      categoryIds: categories.map(category => category.id),
    },
    categories,
    questions: [],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv[2] ? new Set(process.argv[2].split(',')) : null;
  const { roster } = references();
  const candidates = roster.filter(row => !row.legacy && (!only || only.has(row.id)));
  let created = 0;
  let skipped = 0;
  for (const row of candidates) {
    const target = new URL(`${row.id}.json`, ADDITIONS_DIR);
    if (existsSync(target)) { skipped++; continue; }
    writeFileSync(target, JSON.stringify(buildFiche(row), null, 2) + '\n');
    created++;
  }
  console.log(`${created} fiches créées, ${skipped} déjà présentes (${candidates.length} candidats).`);
}
