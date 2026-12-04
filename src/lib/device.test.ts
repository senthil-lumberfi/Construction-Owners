/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'

import { decodeDeviceCookie, encodeDeviceCookie, maskEmail, rememberId } from './device.ts'

const SECRET = 'test-secret'

test('a list round-trips, most recent first', () => {
  const v = encodeDeviceCookie([12, 7, 3], SECRET)
  assert.match(v, /^12-7-3\./)
  assert.deepEqual(decodeDeviceCookie(v, SECRET), [12, 7, 3])
})

test('the old single-id cookie still reads (as a one-item list)', () => {
  // Exactly how the previous version signed `visitor_id`.
  const old = `42.${createHmac('sha256', SECRET).update('visitor:42').digest('base64url')}`
  assert.deepEqual(decodeDeviceCookie(old, SECRET), [42])
})

test('tampered, foreign or malformed cookies are ignored', () => {
  const v = encodeDeviceCookie([12, 7], SECRET)
  assert.deepEqual(decodeDeviceCookie(v.replace('12-7', '12-8'), SECRET), [])
  assert.deepEqual(decodeDeviceCookie(v, 'other-secret'), [])
  for (const bad of ['', null, undefined, 'abc', '12', '.mac', '12-.x', '1,2.x'])
    assert.deepEqual(decodeDeviceCookie(bad, SECRET), [], String(bad))
})

test('remembering moves an id to the front and keeps five', () => {
  assert.deepEqual(rememberId([], 5), [5])
  assert.deepEqual(rememberId([1, 2, 3], 2), [2, 1, 3])
  assert.deepEqual(rememberId([1, 2, 3, 4, 5], 6), [6, 1, 2, 3, 4])
  // A longer list from elsewhere is cut to five when read.
  const long = encodeDeviceCookie([1, 2, 3, 4, 5, 6, 7], SECRET)
  assert.deepEqual(decodeDeviceCookie(long, SECRET), [1, 2, 3, 4, 5])
})

test('emails are masked to the first letter and the domain', () => {
  assert.equal(maskEmail('nimesh@gmail.com'), 'n***@gmail.com')
  assert.equal(maskEmail('a@b.co'), 'a***@b.co')
  assert.equal(maskEmail('broken'), '***')
})
