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
const special = {
  IL: ['Quel lac salé se trouve entre la Jordanie et la rive où se situent Israël et la Cisjordanie ?', 'Mer Morte', 'Mer Caspienne', 'Lac Baïkal', 'Lac Victoria'],
  PS: ['Dans quelle ville de Cisjordanie se trouve la basilique de la Nativité ?', 'Bethléem', 'Naplouse', 'Jénine', 'Hébron'],
  YE: ['Quel archipel du Yémen est connu pour ses dragonniers au port en forme de parasol ?', 'Socotra', 'Comores', 'Seychelles', 'Maldives'],
  MC: ['Quel pays partage une frontière terrestre avec Monaco ?', 'France', 'Italie', 'Espagne', 'Suisse'],
  VA: ['Quelle ville entoure l’État de la Cité du Vatican ?', 'Rome', 'Milan', 'Turin', 'Florence'],
  KI: ['Quel océan entoure les îles de Kiribati ?', 'Océan Pacifique', 'Océan Indien', 'Océan Atlantique', 'Océan Arctique'],
  NR: ['Quel gisement a historiquement joué un rôle central dans l’économie de Nauru ?', 'Phosphate', 'Charbon', 'Pétrole', 'Sel gemme'],
  TV: ['Sur quel atoll se trouvent les principales institutions de Tuvalu ?', 'Funafuti', 'Tarawa', 'Majuro', 'Kwajalein'],
};

export function starter(country) {
  const { id, code, continentId, capital } = country;
  const name = countryName(code);
  const category = `${id}_culture`;
  const capitalPool = roster.filter(row => row.capital && row.capital !== capital).map(row => row.capital);
  const nearby = roster.filter(row => row.continentId === continentId && row.capital && row.capital !== capital).map(row => row.capital);
  const offset = code.charCodeAt(1) % Math.max(1, nearby.length);
  const distractors = [...new Set([...nearby.slice(offset), ...nearby, ...capitalPool])].slice(0, 3);
  const fact = special[code] ?? [`Quelle est la capitale de ce pays : ${name} ?`, capital, ...distractors];
  const sides = Object.values(regionNames).filter(region => region !== regionNames[continentId]);
  const continentAlternatives = Object.keys(regionNames).filter(key => key !== continentId && !(continentId === 'asia' && ['europe'].includes(key)) && !(continentId === 'europe' && ['asia'].includes(key))).map(key => regionNames[key]);
  const facts = (['RU','TR','AM','AZ','GE','CY','KZ'].includes(code) ? [fact] : [fact, [
    continentId === 'north_america' ? `Quel continent regroupe le pays suivant, en comptant les Caraïbes ? ${name}.` : `Dans quel continent se situe ce pays : ${name} ?`,
    regionNames[continentId], ...(continentAlternatives.length >= 3 ? continentAlternatives : sides).slice(0, 3),
  ]]);
  const questions = facts.map(([text, answer, ...wrong], i) => {
    const correctIndex = (code.charCodeAt(0) + i) % 4;
    const options = [...wrong]; options.splice(correctIndex, 0, answer);
    if (options.length !== 4 || options.some(value => !value) || new Set(options).size !== 4) throw new Error(`Options invalides : ${id}`);
    return { id: `continental_roster_v1_${id}_${i + 1}`, category, text, options, correctIndex,
      explanation: `Réponse : ${answer}.`, difficulty: 1, timeLimitSeconds: 20, countryId: id, continentId };
  });
  return {
    country: { id, name, countryCode: code, continentId, capital: capital || '', enabled: true,
      flagEmoji: String.fromCodePoint(...Array.from(code, letter => 0x1f1e6 + letter.charCodeAt(0) - 65)),
      color: colors[continentId], categoryIds: [category] },
    category: { id: category, name: 'Culture', description: `Repères culturels et géographiques : ${name}`, color: 0x8b5cf6,
      icon: '', order: 0, enabled: true, countryIds: [id], questionCount: questions.length },
    questions,
  };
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
  return {
    reference: 195, covered: [...seen.keys()].filter(code => !outsiders.has(code)).length,
    missingByContinent: Object.fromEntries(Object.keys(regionNames).map(continent => [continent, missing.filter(row => row.continentId === continent).map(row => row.code)])),
    outsideReference: [...seen.keys()].filter(code => outsiders.has(code)).sort(),
    unresolved: [...unresolved].sort(), conflicts: conflicts.sort(), duplicates,
    withoutQuestions: roster.filter(row => !outsiders.has(row.code) && seen.has(row.code) && !questionCodes.has(row.code)).map(row => row.code),
    missingWithoutStarter: missing.filter(row => row.legacy).map(row => row.code),
    entries: missing.filter(row => !row.legacy).map(starter),
  };
}
