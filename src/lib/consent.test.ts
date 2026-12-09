/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import {
  ALERT_CONSENT_VERSION,
  ALERT_CONSENT_VERSIONS,
  OPT_IN_CONSENT_VERSION,
  OPT_IN_CONSENT_VERSIONS,
  countryCode,
  needsExpressConsent,
} from './consent.ts'

const ca = JSON.parse(readFileSync(new URL('../../messages/ca.json', import.meta.url), 'utf8'))

test('the Canada alert consent text is the current version’s wording (change both together)', () => {
  assert.equal(ca.alerts.consent, ALERT_CONSENT_VERSIONS[ALERT_CONSENT_VERSION])
})

test('the Canada profile opt-in text is the current version’s wording (change both together)', () => {
  assert.equal(ca.profile.optIn, OPT_IN_CONSENT_VERSIONS[OPT_IN_CONSENT_VERSION])
})

test('only the Canada site asks for express consent', () => {
  assert.equal(needsExpressConsent('ca'), true)
  assert.equal(needsExpressConsent('us'), false)
  assert.equal(needsExpressConsent(undefined), false)
})

test('country codes come only from a two-letter header', () => {
  assert.equal(countryCode('CA'), 'CA')
  assert.equal(countryCode(null), null)
  assert.equal(countryCode('Canada'), null)
})
