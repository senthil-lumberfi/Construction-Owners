import assert from 'node:assert/strict'
import { test } from 'node:test'

import { linkWarning, nounOf } from './link-warning.ts'

test('Canada: the wording from the request', () => {
  assert.equal(
    linkWarning({ title: 'World of Concrete 2027', noun: 'event', locale: 'ca' }),
    "⚠ World of Concrete 2027 isn't on the Canada site, so this is hidden on /ca. Pick a Canadian item or tick Canada on that event.",
  )
})

test('US: the same for Canada-only items', () => {
  assert.equal(
    linkWarning({ title: 'Toronto', noun: 'city', locale: 'us' }),
    "⚠ Toronto isn't on the US site, so this is hidden on the US site. Pick a US item or tick United States on that city.",
  )
})

test('Canada hero: says what shows instead', () => {
  const w = linkWarning({
    title: 'World of Concrete 2027',
    noun: 'event',
    locale: 'ca',
    hero: true,
  })
  assert.match(w, /so \/ca shows the first featured Canadian event in the hero instead/)
  assert.match(w, /tick Canada on that event\.$/)
})

test('US hero: no fallback on the US site, so the plain warning', () => {
  assert.match(
    linkWarning({ title: 'X', noun: 'event', locale: 'us', hero: true }),
    /so this is hidden on the US site/,
  )
})

test('item on the site but without a page there', () => {
  assert.equal(
    linkWarning({ title: 'Las Vegas', noun: 'city', locale: 'ca', noPage: true }),
    '⚠ Las Vegas has no page on the Canada site yet (nothing published there), so this link is hidden on /ca.',
  )
})

test('nounOf lowercases the label', () => {
  assert.equal(nounOf('State or province', 'item'), 'state or province')
  assert.equal(nounOf({ en: 'x' }, 'event'), 'event')
})

test('a typed path that matches nothing', () => {
  assert.equal(
    linkWarning({ title: '/cities/nowhere', noun: 'city', locale: 'ca', missing: true }),
    '⚠ Nothing uses the address /cities/nowhere, so this link is hidden on /ca.',
  )
})
