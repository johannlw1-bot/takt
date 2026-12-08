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

/** How well a name matches what was typed: 1 exact, 0.8 starts with it, 0.6 contains all words, else 0.3. */
export function textMatch(query: string, name: string): number {
  const q = normalizeName(query)
  const n = normalizeName(name)
  if (!q) return 0
  if (n === q) return 1
  if (n.startsWith(q)) return 0.8
  // Every typed word starts a word of the name ("keleti budapest" → "Budapest-Keleti").
  const nameWords = n.split(' ')
  if (q.split(' ').every((w) => nameWords.some((nw) => nw.startsWith(w)))) return 0.6
  return 0.3
}
