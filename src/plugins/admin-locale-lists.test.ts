import assert from 'node:assert/strict'
import test from 'node:test'

import { inheritSearch } from './admin-locale-lists.ts'

const like = (v: string) => ({ like: v })

test('Canada list search: matches the Canada title, or the US one where Canada inherits', () => {
  // Payload's list search, combined with a filter.
  const where = {
    and: [
      { availableIn: { in: ['ca'] } },
      { or: [{ name: like('concrete') }, { slug: like('concrete') }] },
    ],
  }
  assert.deepEqual(inheritSearch(where, new Set(['name'])), {
    and: [
      { availableIn: { in: ['ca'] } },
      {
        or: [
          {
            and: [
              {
                or: [
                  { name: like('concrete') },
                  { and: [{ name: { exists: false } }, { 'name.us': like('concrete') }] },
                ],
              },
            ],
          },
          { slug: like('concrete') },
        ],
      },
    ],
  })
})

test('other conditions and fields are left alone', () => {
  const where = { name: { equals: 'X' }, organizer: like('abc') }
  assert.deepEqual(inheritSearch(where, new Set(['name'])), where)
})
