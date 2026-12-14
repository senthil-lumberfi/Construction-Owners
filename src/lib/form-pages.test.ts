/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { FORM_PAGES_COPY } from '../data/copy.ts'
import {
  FORM_DEFAULTS,
  formPage,
  formPages,
  validateEmail,
  validateFormId,
  validatePortalId,
} from './form-pages.ts'
import { hubSpotEmbedScriptUrl } from './hubspot.ts'
import { routesFor } from './routes.ts'

const FORM = '1a2b3c4d-1234-5678-9abc-1234567890ab'

test('before Site settings are saved: the client’s forms and the default wording', () => {
  const p = formPages(null)
  assert.deepEqual(p.submitEvent.form, {
    portalId: '24336868',
    formId: '7b75fbd4-3e29-40b5-a89a-c5fc194d9c7b',
    region: 'na1',
  })
  assert.equal(p.mediaPartner.form?.formId, 'f2a9da48-af17-4ce5-b5d7-58f7c7ad209e')
  assert.equal(p.submitEvent.heading, FORM_PAGES_COPY.submitEvent.heading)
  assert.equal(p.mediaPartner.intro, FORM_PAGES_COPY.mediaPartner.intro)
  assert.equal(p.submitEvent.contactEmail, null)
})

test('saved settings win; a cleared heading uses the default, a cleared intro is hidden', () => {
  const p = formPage(
    {
      hubspotPortalId: ' 1234567 ',
      hubspotRegion: 'eu1',
      contactEmail: ' events@example.com ',
      submitEvent: { formId: FORM, heading: '  ', intro: '' },
    },
    'submitEvent',
  )
  assert.deepEqual(p.form, { portalId: '1234567', formId: FORM, region: 'eu1' })
  assert.equal(p.heading, FORM_PAGES_COPY.submitEvent.heading)
  assert.equal(p.intro, '')
  assert.equal(p.contactEmail, 'events@example.com')
})

test('missing or malformed IDs: no form (the page shows the fallback message)', () => {
  const base = { hubspotPortalId: '1234567', mediaPartner: { formId: FORM } }
  assert.ok(formPage(base, 'mediaPartner').form)
  assert.equal(formPage({ ...base, hubspotPortalId: '' }, 'mediaPartner').form, null)
  assert.equal(formPage({ ...base, hubspotPortalId: 'abc' }, 'mediaPartner').form, null)
  assert.equal(formPage({ ...base, mediaPartner: { formId: 'x' } }, 'mediaPartner').form, null)
  assert.equal(formPage(base, 'submitEvent').form, null)
  // An unknown region falls back to na1; a bad email is left out.
  assert.equal(formPage({ ...base, hubspotRegion: 'zz' }, 'mediaPartner').form?.region, 'na1')
  assert.equal(formPage({ ...base, contactEmail: 'nope' }, 'mediaPartner').contactEmail, null)
})

test('validators accept empty values and refuse malformed ones', () => {
  for (const v of [validatePortalId, validateFormId, validateEmail]) assert.equal(v(''), true)
  assert.equal(validatePortalId(FORM_DEFAULTS.hubspotPortalId), true)
  assert.equal(typeof validatePortalId('12ab'), 'string')
  assert.equal(validateFormId(FORM_DEFAULTS.formIds.submitEvent), true)
  assert.equal(typeof validateFormId('7b75fbd4'), 'string')
  assert.equal(validateEmail('events@example.com'), true)
  assert.equal(typeof validateEmail('events@'), 'string')
})

test('embed script and page addresses', () => {
  assert.equal(
    hubSpotEmbedScriptUrl('24336868', 'na1'),
    'https://js.hsforms.net/forms/embed/24336868.js',
  )
  assert.equal(
    hubSpotEmbedScriptUrl('24336868', 'eu1'),
    'https://js-eu1.hsforms.net/forms/embed/24336868.js',
  )
  assert.equal(routesFor('us').submitEvent(), '/submit-event')
  assert.equal(routesFor('ca').mediaPartner(), '/ca/media-partner')
})
