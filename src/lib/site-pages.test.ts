import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { test } from 'node:test'

import { PRIVACY_SLUG, RESERVED_SLUGS, noteParts, validatePageSlug } from './site-pages.ts'

test('every route folder of the site is a reserved page slug', () => {
  const dir = new URL('../app/(frontend)/[locale]/', import.meta.url)
  const folders = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('['))
    .map((d) => d.name)
  assert.ok(folders.includes('events'))
  for (const f of folders) assert.ok(RESERVED_SLUGS.has(f), `${f} is not reserved`)
  // Canada's word for states, and the locale prefix.
  assert.ok(RESERVED_SLUGS.has('provinces'))
  assert.ok(RESERVED_SLUGS.has('ca'))
})

test('page slugs: reserved ones are refused, others pass', () => {
  assert.equal(validatePageSlug(PRIVACY_SLUG), true)
  assert.equal(validatePageSlug('terms-of-use'), true)
  assert.equal(validatePageSlug(''), true)
  assert.equal(validatePageSlug(null), true)
  assert.match(String(validatePageSlug('events')), /already used/)
  assert.match(String(validatePageSlug('provinces')), /already used/)
})

test('the form note links the words in square brackets', () => {
  assert.deepEqual(
    noteParts('We use your details to send event updates. See our [Privacy policy].'),
    {
      before: 'We use your details to send event updates. See our ',
      link: 'Privacy policy',
      after: '.',
    },
  )
  assert.deepEqual(noteParts('[Privacy policy]'), { before: '', link: 'Privacy policy', after: '' })
})

test('a note without brackets is plain text; stray brackets are dropped', () => {
  assert.deepEqual(noteParts('We use your details.'), {
    before: 'We use your details.',
    link: '',
    after: '',
  })
  assert.deepEqual(noteParts('See [] and ] here'), {
    before: 'See  and  here',
    link: '',
    after: '',
  })
  assert.deepEqual(noteParts('A [first] and [second].'), {
    before: 'A ',
    link: 'first',
    after: ' and second.',
  })
  assert.deepEqual(noteParts(null), { before: '', link: '', after: '' })
})
