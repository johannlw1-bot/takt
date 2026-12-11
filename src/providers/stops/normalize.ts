/**
 * Spelling-tolerant comparison of stop names: case, accents and umlauts, ß, hyphens and
 * punctuation don't matter, common abbreviations are spelled out.
 * "Wien Hbf" = "wien hauptbahnhof", "Budapest-Keleti" = "budapest keleti", "Cais do Sodré" = "cais do sodre".
 */
const ABBREVIATIONS: Record<string, string> = {
  hbf: 'hauptbahnhof',
  bhf: 'bahnhof',
  bf: 'bahnhof',
  st: 'sankt',
  stn: 'station',
  sta: 'station',
  pu: 'palyaudvar',
}

/** Words that say "station" in many languages: they don't identify a place. */
const GENERIC = new Set([
  'hauptbahnhof', 'bahnhof', 'station', 'stazione', 'estacion', 'estacao', 'gare', 'palyaudvar', 'dworzec',
  'nadrazi', 'centraal', 'central', 'centrale', 'terminal', 'terminus', 'stop', 'halt', 'haltestelle', 'eki',
  'railway', 'train', 'bus', 'metro', 'ferry', 'de', 'do', 'da', 'del', 'di', 'la', 'le', 'the', 'am', 'an', 'der',
])

export function normalizeName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .map((w) => ABBREVIATIONS[w] ?? w)
    .join(' ')
}

/** The words of a name that identify the place (not "station", "hbf", "de"…). */
export function significantTokens(name: string): string[] {
  return normalizeName(name)
    .split(' ')
    .filter((w) => w.length >= 3 && !GENERIC.has(w))
}

/** Do two names plausibly mean the same stop? Same normalized name, or a shared identifying word. */
export function similarNames(a: string, b: string): boolean {
  const na = normalizeName(a)
  const nb = normalizeName(b)
  if (na === nb || na.includes(nb) || nb.includes(na)) return true
  const tb = new Set(significantTokens(b))
  return significantTokens(a).some((w) => tb.has(w))
}

/** The identifying part of a typed query: "Tokyo Station" → "tokyo", "Wien Hbf" → "wien". */
export const placeWords = (text: string) => significantTokens(text).join(' ')

/**
 * How well a name matches what was typed: 1 exact; 0.9 the same place words, with or without
 * "station", "Hbf" … ("Tokyo Station" = "Tokyo"); 0.8 starts with it; 0.6 contains all typed words
 * (or all place words); else 0.3.
 */
export function textMatch(query: string, name: string): number {
  const q = normalizeName(query)
  const n = normalizeName(name)
  if (!q) return 0
  if (n === q) return 1
  const place = placeWords(query)
  if (place && place === placeWords(name)) return 0.9
  if (n.startsWith(q)) return 0.8
  // Every typed word starts a word of the name ("keleti budapest" → "Budapest-Keleti").
  const nameWords = n.split(' ')
  const startsAWord = (w: string) => nameWords.some((nw) => nw.startsWith(w))
  if (q.split(' ').every(startsAWord)) return 0.6
  // "Cape Town Station" still finds "Cape Town": the generic words need not be in the name.
  if (place && place.split(' ').every(startsAWord)) return 0.6
  return 0.3
}

/**
 * "Estación Central Lima": the stop's name plus words of its city, in either order. Typing the city
 * to tell apart stops with generic names is a strong signal (0.95, above a mere place match).
 */
export function nameWithCityMatch(query: string, name: string, city: string | undefined): number {
  if (!city) return 0
  const q = normalizeName(query)
  const n = normalizeName(name)
  const cityWords = normalizeName(city).split(' ')
  const inCity = (rest: string) => {
    const words = rest.trim().split(' ').filter(Boolean)
    return words.length > 0 && words.every((w) => cityWords.some((c) => c.startsWith(w)))
  }
  if (!n || q === n) return 0
  if (q.startsWith(n + ' ') && inCity(q.slice(n.length))) return 0.95
  if (q.endsWith(' ' + n) && inCity(q.slice(0, -n.length))) return 0.95
  return 0
}
