/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { optInFields } from './opt-in.ts'

const now = '2026-12-07T00:00:00.000Z'
const unsubscribed = {
  emailOptIn: false,
  optInAt: null,
  emailStatus: 'unsubscribed' as const,
}

test('a restored profile cannot undo an unsubscribe', () => {
  assert.deepEqual(optInFields(true, unsubscribed, { restore: true, now }), {
    emailOptIn: false,
    optInAt: null,
    emailStatus: 'unsubscribed',
  })
})

test('a restored profile keeps a stored opt-in and its first date', () => {
  const stored = { emailOptIn: true, optInAt: '2026-01-01T00:00:00.000Z', emailStatus: 'ok' as const }
  assert.deepEqual(optInFields(false, stored, { restore: true, now }), {
    emailOptIn: true,
    optInAt: '2026-01-01T00:00:00.000Z',
    emailStatus: 'ok',
  })
})

test('a restored profile with nothing stored uses its own choice', () => {
  assert.deepEqual(optInFields(true, undefined, { restore: true, now }), {
    emailOptIn: true,
    optInAt: now,
    emailStatus: 'ok',
  })
})

test('ticking the box in the form re-subscribes after an unsubscribe', () => {
  assert.deepEqual(optInFields(true, unsubscribed, { now }), {
    emailOptIn: true,
    optInAt: now,
    emailStatus: 'ok',
  })
})

test('a bounce is never cleared', () => {
  const bounced = { emailOptIn: true, optInAt: now, emailStatus: 'bounced' as const }
  assert.equal(optInFields(true, bounced, { now }).emailStatus, 'bounced')
})
