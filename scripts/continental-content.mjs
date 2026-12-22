import { readFileSync } from 'node:fs';

// Deliberately count distinct authored facts, not question permutations.
export const TARGET_PER_CATEGORY = 30;
export const CATEGORY_NAMES = Object.freeze({
  histoire: 'Histoire', culture: 'Culture', gastronomie: 'Gastronomie', sport: 'Sport',
  personnalites: 'Personnalités', musique: 'Musique', nature: 'Nature', geographie: 'Géographie',
});
const fields = ['iso', 'histoire_evenement', 'annee', 'culture', 'gastronomie', 'sport', 'personnalites', 'musique', 'nature', 'geographie'];
const [header, ...lines] = readFileSync(new URL('../content/continental/fiches.tsv', import.meta.url), 'utf8').trimEnd().split(/\r?\n/);
if (header !== fields.join('\t')) throw new Error('Colonnes de fiches continentales invalides.');
const rows = new Map(lines.map((line, i) => {
  const values = line.split('\t').map(value => value.trim());
  if (values.length !== fields.length || values.some(value => !value) || !/^[A-Z]{2}$/.test(values[0]) || !/^\d{4}$/.test(values[2])) {
    throw new Error(`Fiche continentale invalide à la ligne ${i + 2}.`);
  }
  return [values[0], Object.fromEntries(fields.map((key, column) => [key, values[column]]))];
}));
if (rows.size !== lines.length) throw new Error('Code ISO dupliqué dans les fiches continentales.');
export const draftedCodes = [...rows.keys()];

const prompts = {
  culture: p => `Quel lieu ou élément de patrimoine est associé à ce pays : ${p} ?`,
  gastronomie: p => `Quelle spécialité est associée à la cuisine de ce pays : ${p} ?`,
  sport: p => `Quel nom est associé à la représentation sportive de ce pays : ${p} ?`,
  personnalites: p => `Quelle personnalité est associée à la vie publique ou culturelle de ce pays : ${p} ?`,
  musique: p => `Quel nom ou tradition musicale est associé à ce pays : ${p} ?`,
  nature: p => `Quel site naturel peut-on trouver dans ce pays : ${p} ?`,
  geographie: p => `Quel lieu géographique se trouve dans ce pays : ${p} ?`,
};

const editorialOverrides = {
  VA: {
    sport: { text: 'Quel est le nom de l’association sportive officiellement créée au Vatican en 2019 ?', wrong: ['Athletics Ireland', 'Swiss Athletics', 'Athletics Canada'] },
    gastronomie: { text: 'Dans la région de Rome, autour de la Cité du Vatican, quelle brioche est traditionnellement garnie de crème fouettée ?', wrong: ['Pain d’épices', 'Bretzel', 'Galette de sarrasin'] },
  },
  AM: { histoire: { text: 'En quelle année l’Arménie a-t-elle voté pour l’indépendance vis-à-vis de l’URSS ?' } },
};

// Immediate neighbors can share foods, geography, sportspeople or music. Use a
// different continent for candidates and review every QCM before publication.
export function buildEditorialEntry(country, regionByCode) {
  const row = rows.get(country.countryCode);
  if (!row) throw new Error(`Fiche manquante : ${country.countryCode}`);
  const foreign = [...rows.values()].filter(other => regionByCode.get(other.iso) !== country.continentId);
  const question = ([key], index) => {
    const fact = key === 'histoire' ? row.annee : row[key];
    const year = Number(row.annee);
    const spin = country.countryCode.charCodeAt(0) * 31 + country.countryCode.charCodeAt(1) + index * 7;
    const shuffled = Array.from({ length: foreign.length }, (_, j) => foreign[(spin + j) % foreign.length]);
    const override = editorialOverrides[row.iso]?.[key];
    const wrong = override?.wrong ?? (key === 'histoire' ? [year - 4 - spin % 8, year + 3 + spin % 11, year + 12 + spin % 6].map(String)
      : [...new Set(shuffled.map(other => other[key]).filter(option => option !== fact))].slice(0, 3));
    const options = [...wrong];
    const correctIndex = spin % 4;
    options.splice(correctIndex, 0, fact);
    if (options.length !== 4 || new Set(options).size !== 4 || options.some(value => !value)) throw new Error(`Choix invalides : ${row.iso}/${key}`);
    const text = override?.text ?? (key === 'histoire'
      ? `Pour ce pays (${country.name}), en quelle année a eu lieu l’événement suivant : ${row.histoire_evenement} ?`
      : prompts[key](country.name));
    return { id: `continental_roster_v2_${country.id}_${key}_01`, category: `${country.id}_${key}`,
      text, options, correctIndex, explanation: key === 'histoire' ? `Cet événement date de ${year}.` : `Réponse : ${fact}.`,
      difficulty: 1, timeLimitSeconds: 30, countryId: country.id, continentId: country.continentId };
  };
  const definitions = Object.entries(CATEGORY_NAMES);
  const questions = definitions.map(question);
  const categories = definitions.map(([key, name], order) => ({ id: `${country.id}_${key}`, name,
    description: `${name} · ${country.name}`, color: 0x8b5cf6, icon: '', order, enabled: true,
    countryIds: [country.id], questionCount: questions.filter(q => q.category === `${country.id}_${key}`).length }));
  return { country: { ...country, categoryIds: categories.map(({ id }) => id) }, categories, questions };
}

export function editorialProgress(entries) {
  const incomplete = entries.flatMap(({ categories, questions }) => categories.flatMap(category => {
    const actual = questions.filter(q => q.category === category.id).length;
    return actual < TARGET_PER_CATEGORY ? [{ id: category.id, actual, target: TARGET_PER_CATEGORY }] : [];
  }));
  return {
    targetPerCategory: TARGET_PER_CATEGORY,
    expectedQuestions: entries.length * Object.keys(CATEGORY_NAMES).length * TARGET_PER_CATEGORY,
    draftedQuestions: entries.reduce((total, entry) => total + entry.questions.length, 0),
    reviewed: false,
    readyToPublish: false,
    incomplete,
  };
}
