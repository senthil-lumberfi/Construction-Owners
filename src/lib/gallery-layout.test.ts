/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  batchGallery,
  type Cell,
  DESKTOP_COLUMNS,
  layoutGallery,
  PHONE_COLUMNS,
  pickBlocks,
} from './gallery-layout.ts'

type Photo = { i: number; h: boolean }
const photos = (n: number, highlighted: number[] = []): Photo[] =>
  Array.from({ length: n }, (_, i) => ({ i, h: highlighted.includes(i) }))

/** Every cell of the grid's rectangle is covered exactly once. Returns the grid as text. */
function assertFull(cells: Cell[], columns: number, label: string): string[] {
  const rows = Math.max(...cells.map((c) => c.row + c.rows - 1))
  const grid = Array.from({ length: rows }, () => Array<number>(columns).fill(0))
  for (const c of cells) {
    assert.ok(c.col >= 1 && c.col + c.cols - 1 <= columns, `${label}: tile outside the grid`)
    for (let r = c.row; r < c.row + c.rows; r++)
      for (let k = c.col; k < c.col + c.cols; k++) grid[r - 1][k - 1]++
  }
  const bad = grid.flat().filter((v) => v !== 1).length
  assert.equal(bad, 0, `${label}: ${bad} empty or overlapping cells\n${grid.map((r) => r.join('')).join('\n')}`)
  return grid.map((r) => r.join(''))
}

test('block choice uses exactly N photos, most A blocks first', () => {
  const size = { A: 5, B: 2, C: 4 }
  for (let n = 2; n <= 16; n++) {
    if (n === 3) continue
    const { mode, blocks } = pickBlocks(n)
    assert.equal(mode, 'blocks')
    assert.equal(
      blocks.reduce((s, b) => s + size[b], 0),
      n,
      `n=${n}`,
    )
    const a = blocks.filter((b) => b === 'A').length
    // No combination with more A blocks exists.
    for (let more = a + 1; more * 5 <= n; more++) {
      const rest = n - more * 5
      const possible = Array.from({ length: Math.floor(rest / 2) + 1 }, (_, b) => (rest - 2 * b) % 4 === 0).some(Boolean)
      assert.ok(!possible, `n=${n}: ${more} A blocks were possible`)
    }
  }
  assert.deepEqual(pickBlocks(1).mode, 'single')
  assert.deepEqual(pickBlocks(3).mode, 'trio')
})

test('B / C mix avoids back-to-back repeats when possible', () => {
  assert.deepEqual(pickBlocks(8).blocks, ['B', 'C', 'B'])
  assert.deepEqual(pickBlocks(6).blocks, ['B', 'C'])
  assert.deepEqual(pickBlocks(13).blocks, ['B', 'A', 'B', 'C'])
  assert.deepEqual(pickBlocks(7).blocks, ['A', 'B'])
})

test('block types alternate when they can', () => {
  for (let n = 2; n <= 16; n++) {
    const { blocks } = pickBlocks(n)
    const kinds = new Set(blocks)
    if (kinds.size < 2) continue
    // A repeat is only allowed once the other types have run out.
    blocks.forEach((b, k) => {
      if (k && b === blocks[k - 1]) {
        assert.ok(!blocks.slice(k).some((x) => x !== b), `n=${n}: ${blocks.join('')} repeats early`)
      }
    })
  }
})

test('N = 1–16: desktop and phone grids are full rectangles, every photo once', () => {
  for (let n = 1; n <= 16; n++) {
    for (const hs of [[], [0], [n - 1], [2, 5, 9], Array.from({ length: n }, (_, i) => i)]) {
      const { tiles } = layoutGallery(photos(n, hs), (p) => p.h)
      assert.equal(tiles.length, n)
      assert.deepEqual(
        tiles.map((t) => t.item.i).sort((a, b) => a - b),
        photos(n).map((p) => p.i),
        `n=${n}: photos lost or repeated`,
      )
      assertFull(tiles.map((t) => t.desktop), DESKTOP_COLUMNS, `n=${n} desktop`)
      assertFull(tiles.map((t) => t.phone), PHONE_COLUMNS, `n=${n} phone`)
      // Only two tile shapes on desktop (plus the single / trio special rows).
      for (const t of tiles) {
        const shape = `${t.desktop.cols}x${t.desktop.rows}`
        assert.ok(['3x1', '6x2', '4x1', '12x1'].includes(shape), `n=${n}: odd tile ${shape}`)
        assert.equal(t.big, shape === '6x2')
        assert.equal(`${t.phone.cols}x${t.phone.rows}`, t.phoneBig ? '2x2' : '1x1')
      }
    }
  }
})

test('highlighted photos fill big slots first, others keep list order', () => {
  const { tiles } = layoutGallery(photos(9, [7]), (p) => p.h) // A + B + B
  const big = tiles.filter((t) => t.big).map((t) => t.item.i)
  assert.equal(big[0], 7, 'first big slot goes to the highlighted photo')
  const rest = tiles.map((t) => t.item.i).filter((i) => i !== 7)
  assert.deepEqual(rest, [0, 1, 2, 3, 4, 5, 6, 8], 'the others stay in list order')
})

test('special cases: 1 photo fills the width, 3 photos share one row', () => {
  const one = layoutGallery(photos(1), () => false)
  assert.deepEqual(one.tiles[0].desktop, { col: 1, row: 1, cols: 12, rows: 1 })
  assert.equal(one.tiles[0].phoneBig, true)
  const three = layoutGallery(photos(3), () => false)
  assert.deepEqual(
    three.tiles.map((t) => t.desktop),
    [1, 5, 9].map((col) => ({ col, row: 1, cols: 4, rows: 1 })),
  )
})

test('load-more batches: initial then fixed-size batches, each a full mosaic', () => {
  for (const [initial, step] of [[6, 6], [4, 6], [6, 3], [1, 1], [10, 5]]) {
    for (let n = 1; n <= 20; n++) {
      for (const hs of [[], [n - 1], [0, n - 1, Math.floor(n / 2)]]) {
        const batches = batchGallery(photos(n, hs), (p) => p.h, initial, step)
        const sizes = batches.map((b) => b.tiles.length)
        const expected = [Math.min(initial, n)]
        for (let left = n - expected[0]; left > 0; left -= step) expected.push(Math.min(step, left))
        assert.deepEqual(sizes, expected, `n=${n} ${initial}/${step}: batch sizes`)
        const all = batches.flatMap((b) => b.tiles.map((t) => t.item.i))
        assert.deepEqual([...all].sort((a, b) => a - b), photos(n).map((p) => p.i), `n=${n}: photos lost`)
        batches.forEach((b, k) => {
          assertFull(b.tiles.map((t) => t.desktop), DESKTOP_COLUMNS, `n=${n} batch ${k} desktop`)
          assertFull(b.tiles.map((t) => t.phone), PHONE_COLUMNS, `n=${n} batch ${k} phone`)
        })
      }
    }
  }
})

test('first batch of 6 is two big + four small, with highlighted photos big', () => {
  const [first, ...rest] = batchGallery(photos(15, [11, 13]), (p) => p.h, 6, 6)
  assert.deepEqual(first.blocks, ['B', 'C'])
  assert.deepEqual(
    first.tiles.filter((t) => t.big).map((t) => t.item.i),
    [11, 13],
    'highlighted photos pulled into the first big slots',
  )
  assert.deepEqual(first.tiles.filter((t) => !t.big).map((t) => t.item.i), [0, 1, 2, 3])
  assert.deepEqual(
    rest.flatMap((b) => b.tiles.map((t) => t.item.i)).sort((a, b) => a - b),
    [4, 5, 6, 7, 8, 9, 10, 12, 14],
  )
  // 15 = 6 + 6 + 3: the last batch is the one-row-of-three case.
  assert.deepEqual(rest.map((b) => b.mode), ['blocks', 'trio'])
})
