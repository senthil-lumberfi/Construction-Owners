/**
 * Media gallery tile placement. Every gallery fills complete rows, with no gaps:
 *
 * Desktop (4 columns): blocks of 5 photos, one large tile (2×2) plus four normal
 * tiles beside it, the large tile alternating left / right per block. Leftover
 * photos fill one last row: 1 → 4 columns, 2 → 2 + 2, 3 → 2 + 1 + 1, 4 → 1 each.
 *
 * Phone (2 columns): each block's large tile spans both columns and two rows,
 * then its normal tiles go in pairs; an odd last photo spans both columns.
 *
 * Large slots take the photos marked "Highlight" first (in list order), then the
 * next photo in the list. Positions are explicit (no auto-flow), so the grid is
 * always a full rectangle. Client-safe; no React.
 */

/** A tile's grid position: 1-based column and row, plus how many it spans. */
export interface Cell {
  col: number
  row: number
  cols: number
  rows: number
}

export interface PlacedTile<T> {
  item: T
  desktop: Cell
  phone: Cell
}

export const DESKTOP_COLUMNS = 4
export const PHONE_COLUMNS = 2
const BLOCK = 5

/** Last-row column spans on desktop, by number of leftover photos. */
const LEFTOVER_SPANS: Record<number, number[]> = {
  1: [4],
  2: [2, 2],
  3: [2, 1, 1],
  4: [1, 1, 1, 1],
}

/**
 * Orders the photos as they appear (large tile first in each block) and places
 * each one. The returned order is the reading and lightbox order.
 */
export function layoutGallery<T>(items: T[], isHighlight: (item: T) => boolean): PlacedTile<T>[] {
  const blocks = Math.floor(items.length / BLOCK)
  const used = new Set<number>()
  const takeNext = () => {
    const i = items.findIndex((_, k) => !used.has(k))
    used.add(i)
    return items[i]
  }
  const takeLarge = () => {
    const i = items.findIndex((it, k) => !used.has(k) && isHighlight(it))
    if (i === -1) return takeNext()
    used.add(i)
    return items[i]
  }

  const out: PlacedTile<T>[] = []
  for (let b = 0; b < blocks; b++) {
    const dRow = b * 2 + 1
    const pRow = b * 4 + 1
    const largeLeft = b % 2 === 0
    const smallCol = largeLeft ? 3 : 1
    out.push({
      item: takeLarge(),
      desktop: { col: largeLeft ? 1 : 3, row: dRow, cols: 2, rows: 2 },
      phone: { col: 1, row: pRow, cols: 2, rows: 2 },
    })
    for (let s = 0; s < 4; s++) {
      out.push({
        item: takeNext(),
        desktop: { col: smallCol + (s % 2), row: dRow + Math.floor(s / 2), cols: 1, rows: 1 },
        phone: { col: 1 + (s % 2), row: pRow + 2 + Math.floor(s / 2), cols: 1, rows: 1 },
      })
    }
  }

  const left = items.length - blocks * BLOCK
  if (left > 0) {
    const dRow = blocks * 2 + 1
    const pRow = blocks * 4 + 1
    let col = 1
    LEFTOVER_SPANS[left].forEach((span, s) => {
      const lastOdd = s === left - 1 && left % 2 === 1
      out.push({
        item: takeNext(),
        desktop: { col, row: dRow, cols: span, rows: 1 },
        phone: lastOdd
          ? { col: 1, row: pRow + Math.floor(s / 2), cols: 2, rows: 1 }
          : { col: 1 + (s % 2), row: pRow + Math.floor(s / 2), cols: 1, rows: 1 },
      })
      col += span
    })
  }
  return out
}

/** CSS `grid-column` / `grid-row` values for a cell. */
export function gridArea(c: Cell): { column: string; row: string } {
  return { column: `${c.col} / span ${c.cols}`, row: `${c.row} / span ${c.rows}` }
}
