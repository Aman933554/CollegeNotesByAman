/**
 * Shared search query parser for Notes/PYQ/Syllabus resource search.
 * Extracts structured year, semester, and unit filters from natural queries
 * (e.g. "2nd year COA unit 2", "5th sem web tech", "sem 3 dstl")
 * and expands common AKTU subject abbreviations.
 */

const SUBJECT_ALIASES: Record<string, string[]> = {
  coa: ["coa", "bcs302", "computer organization"],
  ds: ["ds", "bcs301", "data structures"],
  dstl: ["dstl", "bcs303", "discrete structures"],
  m4: ["m4", "bas403", "mathematics-iv", "mathematics 4"],
  tafl: ["tafl", "bcs402", "theory of automata"],
  uhv: ["uhv", "bve401", "universal human values"],
  uhvpe: ["uhvpe", "bve401", "universal human values"],
  tc: ["tc", "bas205", "technical communication"],
  os: ["os", "bcs401", "operating systems"],
  dbms: ["dbms", "database management"],
  daa: ["daa", "design & analysis of algorithm", "design and analysis"],
  mlt: ["mlt", "machine learning techniques"],
  dwdm: ["dwdm", "data warehousing"],
  eitk: ["eitk", "indian tradition"],
  wt: ["wt", "web technology", "bcs502"],
  cn: ["cn", "computer networks"],
  se: ["se", "software engineering"],
  cd: ["cd", "compiler design"],
  ai: ["ai", "artificial intelligence"],
  nlp: ["nlp", "natural language processing"],
  cc: ["cc", "cloud computing"],
  oosd: ["oosd", "object oriented"],
  cg: ["cg", "computer graphics"],
  ip: ["ip", "image processing"],
};

const YEAR_WORD_MAP: Record<string, number> = {
  "1st": 1,
  first: 1,
  "1": 1,
  "2nd": 2,
  second: 2,
  "2": 2,
  "3rd": 3,
  third: 3,
  "3": 3,
  "4th": 4,
  fourth: 4,
  "4": 4,
};

export interface ParsedSearchQuery {
  yearNumber: number | null;
  semesterNumber: number | null;
  unitNumber: number | null;
  tokens: string[];
}

export function sanitizeSearchFragment(value: string): string {
  return value.replace(/[,()*%'"\\]/g, " ").replace(/\s+/g, " ").trim();
}

export function expandSearchToken(token: string): string[] {
  const lower = token.toLowerCase();
  return SUBJECT_ALIASES[lower] ?? [lower];
}

export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  let working = ` ${sanitizeSearchFragment(rawQuery).toLowerCase()} `;
  let yearNumber: number | null = null;
  let semesterNumber: number | null = null;
  let unitNumber: number | null = null;

  working = working.replace(
    /\s(1st|first|2nd|second|3rd|third|4th|fourth)\s+(?:year|yr)\s/g,
    (_m, yr) => {
      yearNumber = YEAR_WORD_MAP[yr] ?? yearNumber;
      return " ";
    }
  );

  working = working.replace(/\s(?:year|yr)\s*([1-4])\s/g, (_m, yr) => {
    yearNumber = Number(yr);
    return " ";
  });

  working = working.replace(
    /\s(?:sem(?:ester)?\s*-?\s*([1-8])|([1-8])(?:st|nd|rd|th)\s*sem(?:ester)?)\s/g,
    (_m, s1, s2) => {
      semesterNumber = Number(s1 || s2);
      return " ";
    }
  );

  working = working.replace(/\s(?:unit|u)\s*-?\s*([1-5])\s/g, (_m, u) => {
    unitNumber = Number(u);
    return " ";
  });

  const tokens = working
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 5);

  return {
    yearNumber,
    semesterNumber,
    unitNumber,
    tokens,
  };
}
