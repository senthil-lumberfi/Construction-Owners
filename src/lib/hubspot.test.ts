/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { hubSpotForms, hubSpotScriptUrl, validateFormId, validatePortalId } from './hubspot.ts'

const FORM = '1a2b3c4d-1234-5678-9abc-1234567890ab'

test('before Site settings are saved: the client’s two forms', () => {
  assert.deepEqual(hubSpotForms(null), {
    submitEvent: {
      portalId: '24336868',
      formId: '7b75fbd4-3e29-40b5-a89a-c5fc194d9c7b',
      region: 'na1',
    },
    mediaPartner: {
      portalId: '24336868',
      formId: 'f2a9da48-af17-4ce5-b5d7-58f7c7ad209e',
      region: 'na1',
    },
  })
})

test('saved settings win; a missing or invalid ID means no form', () => {
  const f = hubSpotForms({
    portalId: ' 1234567 ',
    region: 'eu1',
    submitEventFormId: ` ${FORM} `,
    mediaPartnerFormId: '',
  })
  assert.deepEqual(f.submitEvent, { portalId: '1234567', formId: FORM, region: 'eu1' })
  assert.equal(f.mediaPartner, null)
  assert.equal(hubSpotForms({ portalId: 'abc', submitEventFormId: FORM }).submitEvent, null)
  // An unknown region falls back to na1.
  assert.equal(
    hubSpotForms({ portalId: '1234567', region: 'zz', submitEventFormId: FORM }).submitEvent
      ?.region,
    'na1',
  )
})

test('validators accept empty values and refuse malformed ones', () => {
  assert.equal(validatePortalId(''), true)
  assert.equal(validateFormId(null), true)
  assert.equal(validatePortalId('24336868'), true)
  assert.equal(typeof validatePortalId('12ab'), 'string')
  assert.equal(validateFormId(FORM), true)
  assert.equal(typeof validateFormId('7b75fbd4'), 'string')
})

test('embed script: one per portal, EU accounts on their own host', () => {
  assert.equal(
    hubSpotScriptUrl('24336868', 'na1'),
    'https://js.hsforms.net/forms/embed/24336868.js',
  )
  assert.equal(
    hubSpotScriptUrl('24336868', 'eu1'),
    'https://js-eu1.hsforms.net/forms/embed/24336868.js',
  )
})
