/**
 * How wide a name's longest word is in the site font (Archivo, bold), in em. The
 * homepage state and province cards use it to size the grid's columns so a name never
 * breaks inside a word: columns drop when the longest word shown wouldn't fit.
 *
 * Widths are each character's advance width in Archivo 700 (measured in the browser),
 * without kerning; a character not listed counts as the widest letter (W), so an
 * unexpected name errs towards fewer, wider columns.
 */
const ARCHIVO_BOLD_EM: Record<string, number> = {
  '0': 0.595,
  '1': 0.596,
  '2': 0.596,
  '3': 0.596,
  '4': 0.597,
  '5': 0.595,
  '6': 0.596,
  '7': 0.587,
  '8': 0.596,
  '9': 0.595,
  A: 0.724,
  B: 0.722,
  C: 0.733,
  D: 0.739,
  E: 0.683,
  F: 0.622,
  G: 0.802,
  H: 0.754,
  I: 0.301,
  J: 0.603,
  K: 0.725,
  L: 0.591,
  M: 0.872,
  N: 0.754,
  O: 0.793,
  P: 0.681,
  Q: 0.793,
  R: 0.73,
  S: 0.679,
  T: 0.641,
  U: 0.748,
  V: 0.694,
  W: 0.964,
  X: 0.706,
  Y: 0.699,
  Z: 0.653,
  a: 0.58,
  b: 0.608,
  c: 0.573,
  d: 0.608,
  e: 0.584,
  f: 0.313,
  g: 0.607,
  h: 0.602,
  i: 0.267,
  j: 0.264,
  k: 0.57,
  l: 0.267,
  m: 0.891,
  n: 0.602,
  o: 0.613,
  p: 0.608,
  q: 0.608,
  r: 0.38,
  s: 0.556,
  t: 0.342,
  u: 0.601,
  v: 0.547,
  w: 0.798,
  x: 0.572,
  y: 0.547,
  z: 0.519,
  À: 0.724,
  Â: 0.724,
  Ç: 0.733,
  È: 0.683,
  É: 0.683,
  Ê: 0.683,
  Ë: 0.683,
  Î: 0.301,
  Ï: 0.301,
  Ô: 0.793,
  Û: 0.748,
  Ü: 0.748,
  à: 0.58,
  â: 0.58,
  ç: 0.573,
  è: 0.584,
  é: 0.584,
  ê: 0.584,
  ë: 0.584,
  î: 0.267,
  ï: 0.267,
  ô: 0.613,
  û: 0.601,
  ü: 0.601,
  '-': 0.333,
  '.': 0.307,
  "'": 0.253,
  '’': 0.28,
  '&': 0.764,
  '(': 0.364,
  ')': 0.364,
  ',': 0.307,
}

const UNKNOWN_EM = 0.97

/** The width of `word` in em (Archivo bold). */
export function wordWidthEm(word: string): number {
  let total = 0
  for (const c of word) total += ARCHIVO_BOLD_EM[c] ?? UNKNOWN_EM
  return total
}

/** The widest single word across `names`, in em (0 for none). Names wrap only at spaces. */
export function longestWordEm(names: string[]): number {
  let widest = 0
  for (const name of names) {
    for (const word of name.split(/\s+/)) widest = Math.max(widest, wordWidthEm(word))
  }
  return widest
}
