import roster from '../data/continental-roster.json';

// ─── Continental Data — 7 continents, including the existing Antarctic entry ─────

export interface IContinentData {
  id: string;
  emoji: string;
  name: string;
  color: string;
  description: string;
  countries: string[];
}

export interface ICountryData {
  id: string;
  name: string;
  continentId: string;
  flagEmoji: string;
  color: string;
}

const countriesByContinent = (continentId: string) => roster.filter(country => country.continentId === continentId).map(country => country.id);
const rosterById = new Map(roster.map(country => [country.id, country]));
const rosterCodes = new Set(roster.map(country => country.code));
export const getCountryCode = (countryId: string, supplied?: string) => {
  const code = typeof supplied === 'string' ? supplied.trim().toUpperCase() : '';
  const id = countryId.trim();
  return /^[A-Z]{2}$/.test(code) ? code : rosterById.get(id.toLowerCase())?.code
    || (rosterCodes.has(id.toUpperCase()) ? id.toUpperCase() : undefined);
};

export const CONTINENTS: IContinentData[] = [
  { id: 'africa', emoji: '🌍', name: 'Afrique', color: '#4CAF50', description: 'Découvrez la richesse culturelle africaine', countries: countriesByContinent('africa') },
  { id: 'asia', emoji: '🌏', name: 'Asie', color: '#E53935', description: 'Explorez la diversité asiatique', countries: countriesByContinent('asia') },
  { id: 'europe', emoji: '🌍', name: 'Europe', color: '#1E88E5', description: 'Plongez dans l\'histoire européenne', countries: countriesByContinent('europe') },
  { id: 'north_america', emoji: '🌎', name: 'Amérique du Nord', color: '#8E24AA', description: 'Découvrez l\'Amérique du Nord', countries: countriesByContinent('north_america') },
  { id: 'south_america', emoji: '🌎', name: 'Amérique du Sud', color: '#FF8F00', description: 'Explorez l\'Amérique du Sud', countries: countriesByContinent('south_america') },
  { id: 'oceania', emoji: '🌊', name: 'Océanie', color: '#00ACC1', description: 'Découvrez les merveilles océaniennes', countries: countriesByContinent('oceania') },
  { id: 'antarctica', emoji: '🧊', name: 'Antarctique', color: '#B0BEC5', description: 'L\'ultime frontière', countries: countriesByContinent('antarctica') },
];

export const STANDARD_CATS = [
  'culture_generale','histoire','geographie','sciences','informatique',
  'football','basketball','cinema','musique','animaux','nature','espace',
  'mathematiques','langues','jeux_video','technologie','business','medecine','art',
];

export const CONTINENTAL_CATS = ['histoire','culture','gastronomie','sport','personnalites','victoria','nature','musique'];

// ─── Country flags (emoji) ─────────────────────────

export const COUNTRY_FLAGS: Record<string, string> = Object.fromEntries(roster.map(({ id, code }) => [
  id, String.fromCodePoint(...Array.from(code, letter => 0x1f1e6 + letter.charCodeAt(0) - 65)),
]));

// ─── Helper functions ──────────────────────────────

export const getContinentById = (id: string) => CONTINENTS.find(c => c.id === id);
export const getCountriesForContinent = (continentId: string) => CONTINENTS.find(c => c.id === continentId)?.countries || [];
export const getFlagEmoji = (countryId: string) => COUNTRY_FLAGS[countryId] || '🏳️';
export const getCountryName = (id: string) => id.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
