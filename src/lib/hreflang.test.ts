/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { absUrl, hreflangLinks } from './hreflang.ts'

const BASE = 'https://example.com'

test('a page on both sites gets en-US, en-CA and x-default (the US page)', () => {
  assert.deepEqual(hreflangLinks({ us: '/states/ontario', ca: '/ca/provinces/ontario' }, BASE), {
    'en-US': 'https://example.com/states/ontario',
    'en-CA': 'https://example.com/ca/provinces/ontario',
    'x-default': 'https://example.com/states/ontario',
  })
})

test('a one-site page gets only its own tag', () => {
  assert.deepEqual(hreflangLinks({ ca: '/ca/events/buildex' }, BASE), {
    'en-CA': 'https://example.com/ca/events/buildex',
  })
  assert.deepEqual(hreflangLinks({ us: '/' }, BASE), { 'en-US': 'https://example.com/' })
})

test('absolute URLs', () => {
  assert.equal(absUrl(BASE, '/'), 'https://example.com/')
  assert.equal(absUrl(`${BASE}/`, '/ca'), 'https://example.com/ca')
  assert.equal(absUrl(BASE, 'https://other.example/x'), 'https://other.example/x')
})
