/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { ALERT_CONSENT_VERSION, ALERT_CONSENT_VERSIONS, needsAlertConsent } from './consent.ts'

const ca = JSON.parse(readFileSync(new URL('../../messages/ca.json', import.meta.url), 'utf8'))

test('the Canada consent text is the current version’s wording (change both together)', () => {
  assert.equal(ca.alerts.consent, ALERT_CONSENT_VERSIONS[ALERT_CONSENT_VERSION])
})

test('only the Canada site asks for alert consent', () => {
  assert.equal(needsAlertConsent('ca'), true)
  assert.equal(needsAlertConsent('us'), false)
  assert.equal(needsAlertConsent(undefined), false)
})
