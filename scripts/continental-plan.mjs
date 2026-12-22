import { buildEditorialEntry, draftedCodes, editorialProgress } from './continental-content.mjs';
import { readFileSync } from 'node:fs';

export const roster = JSON.parse(readFileSync(new URL('../src/data/continental-roster.json', import.meta.url), 'utf8'));
const names = new Intl.DisplayNames('fr', { type: 'region', fallback: 'none' });
const normalize = value => String(value ?? '').normalize('NFKD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const regionNames = { africa: 'Afrique', asia: 'Asie', europe: 'Europe', north_america: 'Amérique du Nord', south_america: 'Amérique du Sud', oceania: 'Océanie' };
const colors = { asia: 0xffe53935, europe: 0xff1e88e5, north_america: 0xff8e24aa, oceania: 0xff00acc1 };
const aliases = { czechia:'CZ', unitedstates:'US', unitedarabemirates:'AE', northkorea:'KP', timorleste:'TL', easttimor:'TL', holysee:'VA', vatican:'VA', stateofpalestine:'PS', palestinianterritories:'PS', macedonia:'MK', federatedstatesofmicronesia:'FM', caboverde:'CV', turkiye:'TR', congodrc:'CD', republicofthecongo:'CG', democraticrepublicofthecongo:'CD' };
const en = new Intl.DisplayNames('en', { type: 'region' });
const lookup = new Map(roster.flatMap(({ id, code }) => [id, code, names.of(code), en.of(code)].map(value => [normalize(value), code])));
const codeOf = value => lookup.get(normalize(value)) ?? (Object.hasOwn(aliases, normalize(value)) ? aliases[normalize(value)] : undefined);
const outsiders = new Set(['AQ', 'TW']);
const countryName = code => ({ PS: 'Palestine', VA: 'Saint-Siège' })[code] ?? names.of(code);
const regionByCode = new Map(roster.map(({ code, continentId }) => [code, continentId]));
const candidateCodes = roster.filter(row => !row.legacy).map(({ code }) => code).sort();
if (JSON.stringify([...draftedCodes].sort()) !== JSON.stringify(candidateCodes)) throw new Error('Les fiches éditoriales et le référentiel divergent.');

function draft(country) {
  const { id, code, continentId, capital } = country;
  return buildEditorialEntry({ id, name: countryName(code), countryCode: code, continentId, capital: capital || '', enabled: true,
    flagEmoji: String.fromCodePoint(...Array.from(code, letter => 0x1f1e6 + letter.charCodeAt(0) - 65)),
    color: colors[continentId] }, regionByCode);
}

export function plan(countries, questions) {
  const seen = new Map();
  const questionCodes = new Set();
  const unresolved = new Set();
  const conflicts = [];
  const tally = (id, code) => { if (!seen.has(code)) seen.set(code, new Set()); seen.get(code).add(id); };
  for (const row of countries) {
    const codes = new Set([row.countryCode, row.iso2, row.id, row.name].map(codeOf).filter(Boolean));
    if (codes.size > 1) conflicts.push(row.id);
    const code = [...codes][0];
    if (code) tally(row.id, code); else unresolved.add(row.id);
  }
  const codesByDocumentId = new Map([...seen].flatMap(([code, ids]) => [...ids].map(id => [id, code])));
  for (const row of questions) {
    if (!row.countryId) continue;
    const code = codesByDocumentId.get(row.countryId) ?? codeOf(row.countryId);
    if (code) { tally(row.countryId, code); questionCodes.add(code); } else unresolved.add(row.countryId);
  }
  const missing = roster.filter(({ code }) => !outsiders.has(code) && !seen.has(code));
  const duplicates = [...seen].filter(([, ids]) => ids.size > 1).map(([code, ids]) => ({ code, ids: [...ids].sort() })).sort((a, b) => a.code.localeCompare(b.code));
  const entries = missing.filter(row => !row.legacy).map(draft);
  return {
    reference: 195, covered: [...seen.keys()].filter(code => !outsiders.has(code)).length,
    missingByContinent: Object.fromEntries(Object.keys(regionNames).map(continent => [continent, missing.filter(row => row.continentId === continent).map(row => row.code)])),
    outsideReference: [...seen.keys()].filter(code => outsiders.has(code)).sort(),
    unresolved: [...unresolved].sort(), conflicts: conflicts.sort(), duplicates,
    withoutQuestions: roster.filter(row => !outsiders.has(row.code) && seen.has(row.code) && !questionCodes.has(row.code)).map(row => row.code),
    missingWithoutStarter: missing.filter(row => row.legacy).map(row => row.code),
    editorial: editorialProgress(entries),
    entries,
  };
}
