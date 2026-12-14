import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  hubSpotScriptUrl,
  runEventBlock,
  validateHubSpotFormId,
  validateHubSpotPortalId,
  validateOptionalLinkUrl,
  type RawRunEvent,
  type RunEventBlock,
  type RunEventButton,
} from './run-event.ts'
import { hubSpotForms } from './hubspot.ts'

const href = (b: RunEventButton | null) => (b?.kind === 'link' ? b.href : undefined)
const ext = (b: RunEventButton | null) => (b?.kind === 'link' ? b.external : undefined)

const full: RawRunEvent = {
  show: { us: true, ca: true },
  heading: 'Running a construction event?',
  list: {
    title: 'List your event',
    badge: 'Free',
    text: 'Add it to the calendar.',
    buttonLabel: 'Submit your event',
    url: 'https://forms.example.com/submit',
  },
  partner: {
    title: 'Make Construction Owners your media partner',
    text: 'News, a photo gallery and an event hub.',
    buttonLabel: 'Talk to us',
    url: '/media-partners',
  },
}

test('off unless "Show block" is ticked for the country (it starts off)', () => {
  assert.equal(runEventBlock(null, 'us', 'us'), null)
  assert.equal(runEventBlock({ ...full, show: null }, 'us', 'us'), null)
  assert.equal(runEventBlock({ ...full, show: { us: true, ca: false } }, 'ca', 'ca'), null)
  assert.equal(runEventBlock({ ...full, show: { us: true, ca: null } }, 'ca', 'ca'), null)
  assert.equal(runEventBlock({ ...full, show: { us: true } }, 'us', 'us')?.cards.length, 2)
})

test('both cards with buttons; site links get /ca on the Canada site', () => {
  const b = runEventBlock(full, 'ca', 'ca')!
  assert.equal(b.heading, 'Running a construction event?')
  assert.deepEqual(
    b.cards.map((c) => [c.key, c.badge, href(c.button), ext(c.button)]),
    [
      ['list', 'Free', 'https://forms.example.com/submit', true],
      ['partner', null, '/ca/media-partners', false],
    ],
  )
})

const SITE_FORMS = hubSpotForms(null)

test('no link: the card opens its default HubSpot form in a popup', () => {
  const blank = {
    ...full,
    list: { ...full!.list, url: null },
    partner: { ...full!.partner, url: '  ' },
  }
  const b = runEventBlock(blank, 'ca', 'ca', SITE_FORMS)!
  assert.deepEqual(
    b.cards.map((c) => c.button),
    [
      {
        kind: 'hubspot',
        label: 'Submit your event',
        portalId: '24336868',
        formId: '7b75fbd4-3e29-40b5-a89a-c5fc194d9c7b',
        region: 'na1',
      },
      {
        kind: 'hubspot',
        label: 'Talk to us',
        portalId: '24336868',
        formId: 'f2a9da48-af17-4ce5-b5d7-58f7c7ad209e',
        region: 'na1',
      },
    ],
  )
  // No default form (or none passed): no button.
  const none = hubSpotForms({
    portalId: '24336868',
    submitEventFormId: '',
    mediaPartnerFormId: 'x',
  })
  assert.deepEqual(
    runEventBlock(blank, 'us', 'us', none)!.cards.map((c) => c.button),
    [null, null],
  )
  assert.equal(runEventBlock(blank, 'us', 'us')!.cards[0].button, null)
  // A link still wins over the default form.
  assert.equal(href(runEventBlock(full, 'us', 'us', SITE_FORMS)!.cards[0].button), full!.list!.url)
})

test('no label, or an invalid link, means no button', () => {
  const b = runEventBlock(
    { ...full, partner: { ...full!.partner, buttonLabel: '  ', url: '/x' } },
    'us',
    'us',
  )!
  assert.equal(b.cards[1].button, null)
  const bad = runEventBlock({ ...full, list: { ...full!.list, url: 'not a link' } }, 'us', 'us')!
  assert.equal(bad.cards[0].button, null)
})

test('an empty card is left out; no cards means no block; empty heading is hidden', () => {
  const one = runEventBlock(
    { ...full, heading: ' ', partner: { title: '', text: null } },
    'us',
    'us',
  )!
  assert.deepEqual(
    one.cards.map((c) => c.key),
    ['list'],
  )
  assert.equal(one.heading, '')
  assert.equal(runEventBlock({ ...full, list: null, partner: { title: ' ' } }, 'us', 'us'), null)
})

test('link fields: empty is fine, anything else must be a valid link', () => {
  assert.equal(validateOptionalLinkUrl(''), true)
  assert.equal(validateOptionalLinkUrl(null), true)
  assert.equal(validateOptionalLinkUrl('https://example.com/form'), true)
  assert.equal(typeof validateOptionalLinkUrl('example'), 'string')
})

const FORM = '1a2b3c4d-1234-5678-9abc-1234567890ab'

test('HubSpot action: a button with portal, form and region (na1 by default)', () => {
  const b = runEventBlock(
    {
      ...full,
      list: { ...full!.list, action: 'hubspot', hubspotPortalId: '1234567', hubspotFormId: FORM },
      partner: {
        ...full!.partner,
        action: 'hubspot',
        hubspotPortalId: '1234567',
        hubspotFormId: FORM,
        hubspotRegion: 'eu1',
      },
    },
    'ca',
    'ca',
  )!
  assert.deepEqual(b.cards[0].button, {
    kind: 'hubspot',
    label: 'Submit your event',
    portalId: '1234567',
    formId: FORM,
    region: 'na1',
  })
  assert.equal(b.cards[1].button?.kind === 'hubspot' && b.cards[1].button.region, 'eu1')
  assert.equal(hubSpotScriptUrl('eu1'), 'https://js-eu1.hsforms.net/forms/embed/v2.js')
  assert.equal(hubSpotScriptUrl('na1'), 'https://js.hsforms.net/forms/embed/v2.js')
})

test('HubSpot action with no IDs uses the default form; half or wrong IDs: no button', () => {
  const own = runEventBlock(
    { ...full, list: { ...full!.list, action: 'hubspot' } },
    'us',
    'us',
    SITE_FORMS,
  )!
  assert.deepEqual(own.cards[0].button, {
    kind: 'hubspot',
    label: 'Submit your event',
    ...SITE_FORMS.submitEvent,
  })
  const cases: { hubspotPortalId?: string; hubspotFormId?: string }[] = [
    { hubspotPortalId: '1234567' },
    { hubspotFormId: FORM },
    { hubspotPortalId: 'abc', hubspotFormId: FORM },
    { hubspotPortalId: '1234567', hubspotFormId: 'not-a-form' },
  ]
  for (const ids of cases) {
    const b: RunEventBlock = runEventBlock(
      { ...full, list: { ...full!.list, action: 'hubspot', ...ids } },
      'us',
      'us',
      SITE_FORMS,
    )!
    assert.equal(b.cards[0].button, null, JSON.stringify(ids))
  }
})

test('validators: HubSpot fields refuse half-filled or malformed IDs, only with that action', () => {
  const hs = (sib: object) => ({ siblingData: { action: 'hubspot', ...sib } })
  assert.equal(validateHubSpotPortalId('', hs({})), true)
  assert.equal(validateHubSpotFormId(null, hs({})), true)
  assert.equal(typeof validateHubSpotPortalId('', hs({ hubspotFormId: FORM })), 'string')
  assert.equal(typeof validateHubSpotFormId('', hs({ hubspotPortalId: '123' })), 'string')
  assert.equal(validateHubSpotPortalId('1234567', hs({})), true)
  assert.equal(typeof validateHubSpotPortalId('12ab', hs({})), 'string')
  assert.equal(validateHubSpotFormId(FORM, hs({})), true)
  assert.equal(typeof validateHubSpotFormId('xyz', hs({})), 'string')
  // With Link, the HubSpot fields aren't checked, and with HubSpot the URL isn't.
  assert.equal(validateHubSpotPortalId('12ab', { siblingData: { action: 'link' } }), true)
  assert.equal(validateOptionalLinkUrl('not a link', hs({})), true)
  assert.equal(
    typeof validateOptionalLinkUrl('not a link', { siblingData: { action: 'link' } }),
    'string',
  )
})
