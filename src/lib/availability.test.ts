/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  availableCountries,
  editorLocaleFor,
  isAvailableIn,
  mustFill,
  showsOn,
} from './availability.ts'
import { docPath } from './locale-paths.ts'
import { DEFAULT_LOCALE, countryOf, isLocale, prefixOf } from './locales.ts'

test('availableCountries: missing or invalid values mean US only', () => {
  assert.deepEqual(availableCountries(undefined), ['us'])
  assert.deepEqual(availableCountries(null), ['us'])
  assert.deepEqual(availableCountries([]), ['us'])
  assert.deepEqual(availableCountries(['fr']), ['us'])
  assert.deepEqual(availableCountries('ca'), ['us'])
  assert.deepEqual(availableCountries(['ca']), ['ca'])
  assert.deepEqual(availableCountries(['us', 'ca', 'xx']), ['us', 'ca'])
})

test('isAvailableIn', () => {
  assert.equal(isAvailableIn(['us'], 'us'), true)
  assert.equal(isAvailableIn(['us'], 'ca'), false)
  assert.equal(isAvailableIn(['ca'], 'us'), false)
  assert.equal(isAvailableIn(['us', 'ca'], 'ca'), true)
  assert.equal(isAvailableIn(undefined, 'us'), true)
})

test('mustFill: items without "Available in" need the US value only', () => {
  assert.equal(mustFill('us'), true)
  assert.equal(mustFill('ca'), false)
  assert.equal(mustFill(undefined), true)
  assert.equal(mustFill('all'), true)
})

test('mustFill: US and Canada items fall back to US text in Canada', () => {
  assert.equal(mustFill('us', ['us', 'ca']), true)
  assert.equal(mustFill('ca', ['us', 'ca']), false)
})

test('mustFill: US-only items never need Canada text', () => {
  assert.equal(mustFill('us', ['us']), true)
  assert.equal(mustFill('ca', ['us']), false)
})

test('mustFill: Canada-only items need Canada text, not US text', () => {
  assert.equal(mustFill('ca', ['ca']), true)
  assert.equal(mustFill('us', ['ca']), false)
})

test('editorLocaleFor: single-country items open in their own locale', () => {
  assert.equal(editorLocaleFor(['ca'], 'us'), 'ca')
  assert.equal(editorLocaleFor(['ca'], 'ca'), null)
  assert.equal(editorLocaleFor(['us'], 'ca'), 'us')
  assert.equal(editorLocaleFor(['us'], 'us'), null)
  assert.equal(editorLocaleFor(['us', 'ca'], 'us'), null)
  assert.equal(editorLocaleFor(['us', 'ca'], 'ca'), null)
})

test('showsOn: sections show unless switched off for a country', () => {
  assert.equal(showsOn(undefined, 'ca'), true)
  assert.equal(showsOn({}, 'ca'), true)
  assert.equal(showsOn({ us: true, ca: null }, 'ca'), true)
  assert.equal(showsOn({ us: true, ca: false }, 'ca'), false)
  assert.equal(showsOn({ us: true, ca: false }, 'us'), true)
})

test('locales: US is the default and has no path prefix', () => {
  assert.equal(DEFAULT_LOCALE, 'us')
  assert.equal(prefixOf('us'), '')
  assert.equal(prefixOf('ca'), '/ca')
  assert.equal(countryOf('ca'), 'ca')
  assert.equal(isLocale('ca'), true)
  assert.equal(isLocale('fr-CA'), false)
})

test('docPath: US paths are unchanged, Canada ones carry /ca', () => {
  assert.equal(docPath('events', 'world-of-concrete'), '/events/world-of-concrete')
  assert.equal(docPath('regions', 'nevada', 'us'), '/states/nevada')
  assert.equal(docPath('events', 'buildex', 'ca'), '/ca/events/buildex')
  assert.equal(docPath('regions', 'ontario', 'ca'), '/ca/provinces/ontario')
  assert.equal(docPath('guides', 'canada', 'ca'), '/ca/guides/canada')
})
