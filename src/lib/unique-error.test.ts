/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isUniqueError } from './unique-error.ts'

test('Payload’s unique-index ValidationError counts as a duplicate', () => {
  const err = Object.assign(new Error('The following field is invalid: email, event_id'), {
    data: { errors: [{ message: 'Value must be unique', path: 'email' }] },
  })
  assert.equal(isUniqueError(err), true)
})

test('a raw database duplicate counts', () => {
  assert.equal(isUniqueError(new Error('duplicate key value violates unique constraint')), true)
})

test('other errors do not', () => {
  assert.equal(isUniqueError(new Error('connection reset')), false)
  assert.equal(isUniqueError(null), false)
  const required = Object.assign(new Error('The following field is invalid: email'), {
    data: { errors: [{ message: 'This field is required.' }] },
  })
  assert.equal(isUniqueError(required), false)
})
