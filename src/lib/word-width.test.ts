import assert from 'node:assert/strict'
import { test } from 'node:test'

import { longestWordEm, wordWidthEm } from './word-width.ts'

test('word widths match the measured Archivo bold widths', () => {
  // Measured in the browser: Massachusetts 7.30em, Saskatchewan 7.02em.
  assert.ok(Math.abs(wordWidthEm('Massachusetts') - 7.3) < 0.05)
  assert.ok(Math.abs(wordWidthEm('Saskatchewan') - 7.02) < 0.05)
})

test('the longest word wins, and names split only at spaces', () => {
  assert.equal(longestWordEm([]), 0)
  assert.equal(longestWordEm(['Prince Edward Island']), wordWidthEm('Edward'))
  assert.equal(longestWordEm(['Ohio', 'Newfoundland and Labrador']), wordWidthEm('Newfoundland'))
})

test('unknown characters count as the widest letter', () => {
  assert.equal(wordWidthEm('Ω'), wordWidthEm('W') + (0.97 - 0.964))
})
