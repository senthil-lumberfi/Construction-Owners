import assert from 'node:assert/strict'
import { test } from 'node:test'

import { FORM_PRIVACY_NOTE, noteParts } from './privacy.ts'
import { routesFor } from './routes.ts'

test('the form note links the words in square brackets', () => {
  assert.deepEqual(noteParts(FORM_PRIVACY_NOTE), {
    before: 'We use your details to send event updates. See our ',
    link: 'Privacy policy',
    after: '.',
  })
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

test('each site links to its own privacy policy', () => {
  assert.equal(routesFor('us').privacy(), '/privacy-policy')
  assert.equal(routesFor('ca').privacy(), '/ca/privacy-policy')
})
