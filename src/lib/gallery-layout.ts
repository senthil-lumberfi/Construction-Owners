/**
 * Media gallery mosaic. Every photo keeps the gallery's aspect ratio, and the grid
 * is always a full rectangle (no empty cells).
 *
 * Tiles come in two sizes: small (1 column × 1 row) and big (2 columns × 2 rows).
 * Desktop has 4 columns, built from blocks:
 *   A = big + 4 small (2 rows), the big tile alternating left / right per A block
 *   B = 2 big side by side (2 rows)
 *   C = 4 small (1 row)
 * `pickBlocks` uses exactly N photos with as many A blocks as possible, then a
 * B / C mix that alternates block types. Special cases: 1 photo fills the width;
 * 3 photos make one row of three equal tiles.
 *
 * Phones have 2 columns: big tiles span the width (2 × 2), small tiles go in
 * pairs, and a small tile left without a partner is shown big instead.
 *
 * Galleries are shown in "Load more" batches (`batchGallery`), each its own mosaic.
 *
 * Big slots go to photos marked "Highlight" first (in list order); the rest of
 * the photos fill the remaining slots in list order. Desktop positions use a
 * 12-column grid (small = 3, big = 6, a third = 4), so three equal tiles fit.
 * Client-safe; no React.
 */

export type GalleryRatio = '3:2' | '4:3' | '16:9' | '1:1'
export const GALLERY_RATIOS: GalleryRatio[] = ['3:2', '4:3', '16:9', '1:1']
export const DEFAULT_GALLERY_RATIO: GalleryRatio = '3:2'

/** Width ÷ height. */
export function ratioValue(r: GalleryRatio): number {
  const [w, h] = r.split(':').map(Number)
  return w / h
}

/** Site settings defaults: photos shown at first, and added per "Load more" click. */
export const DEFAULT_GALLERY_INITIAL = 6
export const DEFAULT_GALLERY_BATCH = 6

export type Block = 'A' | 'B' | 'C'
/** `single`: one full-width photo; `trio`: one row of three; `blocks`: A/B/C blocks. */
export type GalleryMode = 'single' | 'trio' | 'blocks'

/**
 * The blocks for N photos, in display order:
 * 1. as many A blocks as possible (the most mosaic-like);
 * 2. then the B / C mix that can be ordered without the same block twice in a
 *    row (e.g. 8 photos: B C B, not B B B B);
 * 3. then as many B blocks as possible.
 * Blocks are ordered with the type that has the most left first (A, B, C on a tie),
 * never the same type twice in a row unless only that type is left.
 */
export function pickBlocks(n: number): { mode: GalleryMode; blocks: Block[] } {
  if (n <= 0) return { mode: 'blocks', blocks: [] }
  if (n === 1) return { mode: 'single', blocks: [] }
  if (n === 3) return { mode: 'trio', blocks: [] }

  // Unavoidable back-to-back repeats once the blocks are interleaved.
  const repeats = (c: Record<Block, number>) => {
    const most = Math.max(c.A, c.B, c.C)
    return Math.max(0, most - (c.A + c.B + c.C - most) - 1)
  }
  let counts: Record<Block, number> | null = null
  for (let a = Math.floor(n / 5); a >= 0 && !counts; a--) {
    const rest = n - 5 * a
    const options: Record<Block, number>[] = []
    for (let b = Math.floor(rest / 2); b >= 0; b--) {
      if ((rest - 2 * b) % 4 === 0) options.push({ A: a, B: b, C: (rest - 2 * b) / 4 })
    }
    // Options run from most B to least, so a stable sort keeps "more B" on ties.
    if (options.length) counts = options.sort((x, y) => repeats(x) - repeats(y))[0]
  }
  // Every N ≥ 2 except 3 has a combination; 3 is handled above.
  if (!counts) throw new Error(`No gallery blocks for ${n} photos`)

  const blocks: Block[] = []
  const order: Block[] = ['A', 'B', 'C']
  const total = counts.A + counts.B + counts.C
  while (blocks.length < total) {
    const prev = blocks[blocks.length - 1]
    const left = order.filter((t) => counts[t] > 0)
    const fresh = left.filter((t) => t !== prev)
    const pool = fresh.length ? fresh : left
    const next = pool.reduce((best, t) => (counts[t] > counts[best] ? t : best), pool[0])
    blocks.push(next)
    counts[next]--
  }
  return { mode: 'blocks', blocks }
}

/** A tile's grid position: 1-based column and row, plus how many it spans. */
export interface Cell {
  col: number
  row: number
  cols: number
  rows: number
}

export interface PlacedTile<T> {
  item: T
  /** Big on desktop (2 × 2). */
  big: boolean
  /** Big on phones (full width, 2 rows). */
  phoneBig: boolean
  /** Desktop position on the 12-column grid. */
  desktop: Cell
  /** Phone position on the 2-column grid. */
  phone: Cell
}

export interface GalleryLayout<T> {
  mode: GalleryMode
  blocks: Block[]
  tiles: PlacedTile<T>[]
}

export const DESKTOP_COLUMNS = 12
export const PHONE_COLUMNS = 2

type Slot = { big: boolean; desktop: Cell }

function desktopSlots(mode: GalleryMode, blocks: Block[], n: number): Slot[] {
  if (mode === 'single') return [{ big: false, desktop: { col: 1, row: 1, cols: 12, rows: 1 } }]
  if (mode === 'trio') {
    return [1, 5, 9].map((col) => ({ big: false, desktop: { col, row: 1, cols: 4, rows: 1 } }))
  }
  const slots: Slot[] = []
  let row = 1
  let aIndex = 0
  for (const b of blocks) {
    if (b === 'A') {
      const bigLeft = aIndex++ % 2 === 0
      const smallCol = bigLeft ? 7 : 1
      slots.push({ big: true, desktop: { col: bigLeft ? 1 : 7, row, cols: 6, rows: 2 } })
      for (let s = 0; s < 4; s++) {
        slots.push({
          big: false,
          desktop: { col: smallCol + (s % 2) * 3, row: row + Math.floor(s / 2), cols: 3, rows: 1 },
        })
      }
      row += 2
    } else if (b === 'B') {
      slots.push({ big: true, desktop: { col: 1, row, cols: 6, rows: 2 } })
      slots.push({ big: true, desktop: { col: 7, row, cols: 6, rows: 2 } })
      row += 2
    } else {
      for (let s = 0; s < 4; s++) {
        slots.push({ big: false, desktop: { col: 1 + s * 3, row, cols: 3, rows: 1 } })
      }
      row += 1
    }
  }
  if (slots.length !== n) throw new Error(`Gallery slots ${slots.length} ≠ photos ${n}`)
  return slots
}

/** Places N photos: picks the blocks, fills big slots (highlights first), then phone positions. */
export function layoutGallery<T>(items: T[], isHighlight: (item: T) => boolean): GalleryLayout<T> {
  const { mode, blocks } = pickBlocks(items.length)
  const slots = desktopSlots(mode, blocks, items.length)

  // Highlighted photos take the big slots in order; everything else keeps list order.
  const bigCount = slots.filter((s) => s.big).length
  const highlighted = items.filter(isHighlight).slice(0, bigCount)
  const rest = items.filter((it) => !highlighted.includes(it))
  const queue = [...highlighted]
  const assigned: T[] = slots.map((s) => (s.big && queue.length ? queue.shift()! : rest.shift()!))

  // Phone: big tiles stay big; small tiles pair up; an unpaired small tile becomes big.
  // The single photo of a one-photo gallery is shown big too.
  const phoneBig = slots.map((s) => s.big || mode === 'single')
  for (let i = 0; i < slots.length; ) {
    if (phoneBig[i]) {
      i++
      continue
    }
    if (i + 1 < slots.length && !phoneBig[i + 1]) i += 2
    else {
      phoneBig[i] = true
      i++
    }
  }
  const phone: Cell[] = []
  let row = 1
  for (let i = 0; i < slots.length; i++) {
    if (phoneBig[i]) {
      phone.push({ col: 1, row, cols: 2, rows: 2 })
      row += 2
    } else {
      phone.push({ col: 1, row, cols: 1, rows: 1 })
      phone.push({ col: 2, row, cols: 1, rows: 1 })
      i++
      row += 1
    }
  }

  return {
    mode,
    blocks,
    tiles: slots.map((s, i) => ({
      item: assigned[i],
      big: s.big,
      phoneBig: phoneBig[i],
      desktop: s.desktop,
      phone: phone[i],
    })),
  }
}

/** Big (2 × 2) slots in the layout for N photos. */
function bigSlotCount(n: number): number {
  return pickBlocks(n).blocks.reduce((sum, b) => sum + (b === 'A' ? 1 : b === 'B' ? 2 : 0), 0)
}

/**
 * Splits the gallery into "Load more" batches: `initial` photos first, then
 * `batch` at a time. Each batch is its own mosaic (a full rectangle, laid out
 * by `layoutGallery`), so batches stack without gaps.
 *
 * Highlighted photos are pulled into the first batch's big slots, even when they
 * come later in the list; the rest keep list order. Later batches still show
 * their own highlighted photos big where they have big slots.
 */
export function batchGallery<T>(
  items: T[],
  isHighlight: (item: T) => boolean,
  initial: number,
  batch: number,
): GalleryLayout<T>[] {
  const first = Math.max(1, Math.floor(initial) || DEFAULT_GALLERY_INITIAL)
  const step = Math.max(1, Math.floor(batch) || DEFAULT_GALLERY_BATCH)
  const firstSize = Math.min(first, items.length)

  const promoted = items.filter(isHighlight).slice(0, bigSlotCount(firstSize))
  const others = items.filter((it) => !promoted.includes(it))
  const fill = new Set(others.slice(0, firstSize - promoted.length))
  // First batch in list order (layoutGallery moves the highlighted ones into big slots).
  const firstItems = items.filter((it) => promoted.includes(it) || fill.has(it))
  const remaining = others.filter((it) => !fill.has(it))

  const batches: T[][] = firstItems.length ? [firstItems] : []
  for (let i = 0; i < remaining.length; i += step) batches.push(remaining.slice(i, i + step))
  return batches.map((b) => layoutGallery(b, isHighlight))
}

/** CSS `grid-column` / `grid-row` values for a cell. */
export function gridArea(c: Cell): { column: string; row: string } {
  return { column: `${c.col} / span ${c.cols}`, row: `${c.row} / span ${c.rows}` }
}
