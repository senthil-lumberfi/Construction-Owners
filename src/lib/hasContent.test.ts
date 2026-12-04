/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { compact, hasContent, hasRichText, isEmpty, joinParts, text } from './hasContent.ts'

const lexical = (...children: object[]) => ({ root: { type: 'root', children } })
const para = (...children: object[]) => ({ type: 'paragraph', children })

test('isEmpty: blanks, placeholders, empty arrays and objects', () => {
  for (const v of [
    null,
    undefined,
    '',
    '   ',
    '\n\t',
    'TBA',
    'tbd',
    'N/A',
    'n/a',
    'NA',
    'none',
    '-',
    '—',
    [],
    [null, ' '],
    {},
    { url: '' },
  ])
    assert.equal(isEmpty(v), true, JSON.stringify(v))
  for (const v of ['Las Vegas', 'NA Convention', 'Nashville', 0, false, ['x'], { url: '/a.jpg' }])
    assert.equal(isEmpty(v), false, JSON.stringify(v))
  assert.equal(hasContent('x'), true)
})

test('hasRichText: Lexical JSON and HTML', () => {
  assert.equal(hasRichText(lexical(para(), para({ type: 'linebreak' }))), false)
  assert.equal(hasRichText(lexical(para({ type: 'text', text: '  ' }))), false)
  assert.equal(hasRichText(lexical(para({ type: 'text', text: 'Hello' }))), true)
  assert.equal(hasRichText(lexical({ type: 'upload', value: 1 })), true)
  assert.equal(hasRichText('<p><br></p><p>&nbsp;</p>'), false)
  assert.equal(hasRichText('<p>Hi</p>'), true)
  assert.equal(hasRichText('<p><img src="a.jpg"></p>'), true)
  assert.equal(hasRichText(null), false)
  assert.equal(isEmpty(lexical(para())), true)
})

test('text and joinParts drop empty parts and their separators', () => {
  assert.equal(text('  Hall A '), 'Hall A')
  assert.equal(text(' TBA '), null)
  assert.equal(joinParts(['Mar 3–5', '', null, 'Las Vegas, NV']), 'Mar 3–5, Las Vegas, NV')
  assert.equal(joinParts(['', ' ', 'N/A']), '')
  assert.equal(joinParts(['A', undefined, 'B'], ' · '), 'A · B')
})

test('compact removes empty properties from structured data', () => {
  assert.deepEqual(
    compact({
      name: 'X',
      description: ' ',
      location: { name: 'Hall', address: { street: '', city: 'Vegas' } },
      organizer: { name: 'Org', url: null },
      image: [''],
      offers: {},
    }),
    {
      name: 'X',
      location: { name: 'Hall', address: { city: 'Vegas' } },
      organizer: { name: 'Org' },
    },
  )
})
