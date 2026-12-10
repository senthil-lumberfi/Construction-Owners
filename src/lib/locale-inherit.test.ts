/** Run with `npm test`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  inheritsValue,
  rowState,
  rowsFromState,
  sameLocaleValue,
  valueAtPath,
} from './locale-inherit.ts'

test('empty means "inherit": null/undefined always, empty string for text only', () => {
  assert.equal(inheritsValue('text', null), true)
  assert.equal(inheritsValue('textarea', ''), true)
  assert.equal(inheritsValue('text', 'x'), false)
  assert.equal(inheritsValue('checkbox', false), false)
  assert.equal(inheritsValue('relationship', undefined), true)
})

test('text: identical is the same; any change is not; empty equals empty', () => {
  assert.equal(sameLocaleValue('text', 'World of Concrete', 'World of Concrete'), true)
  assert.equal(sameLocaleValue('text', 'World of Concrete ', 'World of Concrete'), false)
  assert.equal(sameLocaleValue('text', '', null), true)
  assert.equal(sameLocaleValue('text', 'x', null), false)
})

test('rich text is compared deeply, ignoring key order', () => {
  const a = { root: { type: 'root', children: [{ type: 'text', text: 'Hi', format: 0 }] } }
  const b = { root: { children: [{ format: 0, text: 'Hi', type: 'text' }], type: 'root' } }
  const c = { root: { type: 'root', children: [{ type: 'text', text: 'Hey', format: 0 }] } }
  assert.equal(sameLocaleValue('richText', a, b), true)
  assert.equal(sameLocaleValue('richText', a, c), false)
})

test('relationships and uploads compare by id, number or string, populated or not', () => {
  assert.equal(sameLocaleValue('relationship', 4, '4'), true)
  assert.equal(sameLocaleValue('upload', { id: 7, updatedAt: 'x', url: '/a.jpg' }, 7), true)
  assert.equal(sameLocaleValue('relationship', [1, 2], [1, 2]), true)
  assert.equal(sameLocaleValue('relationship', [1, 2], [2, 1]), false)
})

test('arrays ignore row ids (they differ per locale)', () => {
  const us = [{ id: 'aaa', label: 'Events', url: '/events' }]
  assert.equal(sameLocaleValue('array', [{ id: 'bbb', label: 'Events', url: '/events' }], us), true)
  assert.equal(sameLocaleValue('array', [{ label: 'Events', url: '/events' }], us), true)
  assert.equal(sameLocaleValue('array', [{ label: 'Shows', url: '/events' }], us), false)
})

test('checkboxes: unset counts as the default', () => {
  assert.equal(sameLocaleValue('checkbox', null, false), true)
  assert.equal(sameLocaleValue('checkbox', null, true, true), true)
  assert.equal(sameLocaleValue('checkbox', false, true, true), false)
})

test('values at form paths, including array rows', () => {
  const doc = { meta: { title: 'T' }, pinned: [{ title: 'A' }, { title: 'B' }] }
  assert.equal(valueAtPath(doc, 'meta.title'), 'T')
  assert.equal(valueAtPath(doc, 'pinned.1.title'), 'B')
  assert.equal(valueAtPath(doc, 'missing.x'), undefined)
})

test('array rows rebuilt from flat form state, and back', () => {
  const state = {
    quickLinks: { value: 2 },
    'quickLinks.0.id': { value: 'r1' },
    'quickLinks.0.label': { value: 'Events' },
    'quickLinks.1.id': { value: 'r2' },
    'quickLinks.1.label': { value: 'Guides' },
    'quickLinks.1.link.url': { value: '/guides' },
    other: { value: 'x' },
  }
  assert.deepEqual(rowsFromState(state, 'quickLinks'), [
    { label: 'Events' },
    { label: 'Guides', link: { url: '/guides' } },
  ])
  assert.deepEqual(rowState({ id: 'r1', label: 'Events', link: { url: '/e' } }), {
    label: { initialValue: 'Events', valid: true, value: 'Events' },
    'link.url': { initialValue: '/e', valid: true, value: '/e' },
  })
})

test('rich text: an empty editor inherits; any text is its own value', () => {
  const empty = { root: { type: 'root', children: [{ type: 'paragraph', children: [] }] } }
  const filled = {
    root: { type: 'root', children: [{ type: 'paragraph', children: [{ text: 'Hi' }] }] },
  }
  assert.equal(inheritsValue('richText', empty), true)
  assert.equal(inheritsValue('richText', null), true)
  assert.equal(inheritsValue('richText', filled), false)
  // An empty string only counts as empty in text fields.
  assert.equal(inheritsValue('select', ''), false)
})
