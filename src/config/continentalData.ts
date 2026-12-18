// ─── Continental Data — matches Flutter game exactly (7 continents) ─────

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

export const CONTINENTS: IContinentData[] = [
  { id: 'africa', emoji: '🌍', name: 'Afrique', color: '#4CAF50', description: 'Découvrez la richesse culturelle africaine', countries: ['algeria','angola','benin','botswana','burkina_faso','burundi','cameroon','cape_verde','central_african_republic','chad','comoros','dr_congo','republic_congo','djibouti','egypt','equatorial_guinea','eritrea','eswatini','ethiopia','gabon','gambia','ghana','guinea','guinea_bissau','ivory_coast','kenya','lesotho','liberia','libya','madagascar','malawi','mali','mauritania','mauritius','morocco','mozambique','namibia','niger','nigeria','rwanda','sao_tome_and_principe','senegal','seychelles','sierra_leone','somalia','south_africa','south_sudan','sudan','tanzania','togo','tunisia','uganda','zambia','zimbabwe'] },
  { id: 'asia', emoji: '🌏', name: 'Asie', color: '#E53935', description: 'Explorez la diversité asiatique', countries: ['bangladesh','cambodia','china','india','indonesia','japan','jordan','laos','malaysia','mongolia','myanmar','nepal','pakistan','philippines','singapore','south_korea','sri_lanka','taiwan','thailand','uae','vietnam'] },
  { id: 'europe', emoji: '🌍', name: 'Europe', color: '#1E88E5', description: 'Plongez dans l\'histoire européenne', countries: ['austria','belgium','croatia','czech_republic','denmark','finland','france','germany','greece','ireland','italy','netherlands','norway','poland','portugal','romania','spain','sweden','switzerland','turkey','united_kingdom'] },
  { id: 'north_america', emoji: '🌎', name: 'Amérique du Nord', color: '#8E24AA', description: 'Découvrez l\'Amérique du Nord', countries: ['belize','canada','costa_rica','cuba','dominican_republic','el_salvador','guatemala','haiti','honduras','jamaica','mexico','nicaragua','panama','trinidad_and_tobago','usa'] },
  { id: 'south_america', emoji: '🌎', name: 'Amérique du Sud', color: '#FF8F00', description: 'Explorez l\'Amérique du Sud', countries: ['argentina','bolivia','brazil','chile','colombia','ecuador','guyana','paraguay','peru','suriname','uruguay','venezuela'] },
  { id: 'oceania', emoji: '🌊', name: 'Océanie', color: '#00ACC1', description: 'Découvrez les merveilles océaniennes', countries: ['australia','fiji','micronesia','new_zealand','palau','papua_new_guinea','samoa','solomon_islands','tonga','vanuatu'] },
  { id: 'antarctica', emoji: '🧊', name: 'Antarctique', color: '#B0BEC5', description: 'L\'ultime frontière', countries: ['antarctica'] },
];

export const STANDARD_CATS = [
  'culture_generale','histoire','geographie','sciences','informatique',
  'football','basketball','cinema','musique','animaux','nature','espace',
  'mathematiques','langues','jeux_video','technologie','business','medecine','art',
];

export const CONTINENTAL_CATS = ['histoire','culture','gastronomie','sport','personnalites','victoria','nature','musique'];

// ─── Country flags (emoji) ─────────────────────────

export const COUNTRY_FLAGS: Record<string, string> = {
  algeria: '🇩🇿', angola: '🇦🇴', benin: '🇧🇯', botswana: '🇧🇼', burkina_faso: '🇧🇫',
  burundi: '🇧🇮', cameroon: '🇨🇲', cape_verde: '🇨🇻', central_african_republic: '🇨🇫', chad: '🇹🇩',
  comoros: '🇰🇲', dr_congo: '🇨🇩', republic_congo: '🇨🇬', djibouti: '🇩🇯', egypt: '🇪🇬',
  equatorial_guinea: '🇬🇶', eritrea: '🇪🇷', eswatini: '🇸🇿', ethiopia: '🇪🇹', gabon: '🇬🇦',
  gambia: '🇬🇲', ghana: '🇬🇭', guinea: '🇬🇳', guinea_bissau: '🇬🇼', ivory_coast: '🇨🇮',
  kenya: '🇰🇪', lesotho: '🇱🇸', liberia: '🇱🇷', libya: '🇱🇾', madagascar: '🇲🇬',
  malawi: '🇲🇼', mali: '🇲🇱', mauritania: '🇲🇷', mauritius: '🇲🇺', morocco: '🇲🇦',
  mozambique: '🇲🇿', namibia: '🇳🇦', niger: '🇳🇪', nigeria: '🇳🇬', rwanda: '🇷🇼',
  sao_tome_and_principe: '🇸🇹', senegal: '🇸🇳', seychelles: '🇸🇨', sierra_leone: '🇸🇱',
  somalia: '🇸🇴', south_africa: '🇿🇦', south_sudan: '🇸🇸', sudan: '🇸🇩', tanzania: '🇹🇿',
  togo: '🇹🇬', tunisia: '🇹🇳', uganda: '🇺🇬', zambia: '🇿🇲', zimbabwe: '🇿🇼',
  bangladesh: '🇧🇩', cambodia: '🇰🇭', china: '🇨🇳', india: '🇮🇳', indonesia: '🇮🇩',
  japan: '🇯🇵', jordan: '🇯🇴', laos: '🇱🇦', malaysia: '🇲🇾', mongolia: '🇲🇳',
  myanmar: '🇲🇲', nepal: '🇳🇵', pakistan: '🇵🇰', philippines: '🇵🇭', singapore: '🇸🇬',
  south_korea: '🇰🇷', sri_lanka: '🇱🇰', taiwan: '🇹🇼', thailand: '🇹🇭', uae: '🇦🇪',
  vietnam: '🇻🇳',
  austria: '🇦🇹', belgium: '🇧🇪', croatia: '🇭🇷', czech_republic: '🇨🇿', denmark: '🇩🇰',
  finland: '🇫🇮', france: '🇫🇷', germany: '🇩🇪', greece: '🇬🇷', ireland: '🇮🇪',
  italy: '🇮🇹', netherlands: '🇳🇱', norway: '🇳🇴', poland: '🇵🇱', portugal: '🇵🇹',
  romania: '🇷🇴', spain: '🇪🇸', sweden: '🇸🇪', switzerland: '🇨🇭', turkey: '🇹🇷',
  united_kingdom: '🇬🇧',
  belize: '🇧🇿', canada: '🇨🇦', costa_rica: '🇨🇷', cuba: '🇨🇺', dominican_republic: '🇩🇴',
  el_salvador: '🇸🇻', guatemala: '🇬🇹', haiti: '🇭🇹', honduras: '🇭🇳', jamaica: '🇯🇲',
  mexico: '🇲🇽', nicaragua: '🇳🇮', panama: '🇵🇦', trinidad_and_tobago: '🇹🇹', usa: '🇺🇸',
  argentina: '🇦🇷', bolivia: '🇧🇴', brazil: '🇧🇷', chile: '🇨🇱', colombia: '🇨🇴',
  ecuador: '🇪🇨', guyana: '🇬🇾', paraguay: '🇵🇾', peru: '🇵🇪', suriname: '🇸🇷',
  uruguay: '🇺🇾', venezuela: '🇻🇪',
  australia: '🇦🇺', fiji: '🇫🇯', micronesia: '🇫🇲', new_zealand: '🇳🇿', palau: '🇵🇼',
  papua_new_guinea: '🇵🇬', samoa: '🇼🇸', solomon_islands: '🇸🇧', tonga: '🇹🇴', vanuatu: '🇻🇺',
  antarctica: '🇦🇶',
};

// ─── Helper functions ──────────────────────────────

export const getContinentById = (id: string) => CONTINENTS.find(c => c.id === id);
export const getCountriesForContinent = (continentId: string) => CONTINENTS.find(c => c.id === continentId)?.countries || [];
export const getFlagEmoji = (countryId: string) => COUNTRY_FLAGS[countryId] || '🏳️';
export const getCountryName = (id: string) => id.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
