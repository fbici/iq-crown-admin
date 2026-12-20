import { getCountryCode } from '../config/continentalData';

const flags = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {
  eager: true, query: '?url', import: 'default',
});

export function CountryFlag({ countryId, code }: { countryId: string; code?: string }) {
  const iso = getCountryCode(countryId, code);
  const src = iso && flags[`/node_modules/flag-icons/flags/4x3/${iso.toLowerCase()}.svg`];
  return src
    ? <img className="studio-country-flag" src={src} width={28} height={21} alt="" loading="lazy" />
    : <span className="studio-country-flag studio-country-flag-fallback" aria-hidden="true">{iso || '—'}</span>;
}
