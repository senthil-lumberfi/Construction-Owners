import assert from 'node:assert/strict'
import { test } from 'node:test'

import { runEventBlock, validateOptionalLinkUrl, type RawRunEvent } from './run-event.ts'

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
    b.cards.map((c) => [c.key, c.badge, c.button?.href, c.button?.external]),
    [
      ['list', 'Free', 'https://forms.example.com/submit', true],
      ['partner', null, '/ca/media-partners', false],
    ],
  )
})

test('no link (or no label, or an invalid link) means no button', () => {
  const b = runEventBlock(
    {
      ...full,
      list: { ...full!.list, url: null },
      partner: { ...full!.partner, buttonLabel: '  ', url: '/x' },
    },
    'us',
    'us',
  )!
  assert.deepEqual(
    b.cards.map((c) => c.button),
    [null, null],
  )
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
