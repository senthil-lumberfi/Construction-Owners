/** Run with `npm test`. Every site has the same UI text keys and placeholders. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { LOCALE_CODES } from './locales.ts'

type Tree = { [key: string]: string | Tree }

const load = (locale: string): Tree =>
  JSON.parse(readFileSync(new URL(`../../messages/${locale}.json`, import.meta.url), 'utf8'))

/** "a.b.c" → the message, for every message in the tree. */
function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>()
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === 'string') out.set(prefix + key, value)
    else for (const [k, v] of flatten(value, `${prefix}${key}.`)) out.set(k, v)
  }
  return out
}

/** {name}, {count, plural…} arguments and <tags> a message uses. */
const placeholders = (s: string) =>
  [...s.matchAll(/\{(\w+)[,}]|<(\w+)>/g)].map((m) => m[1] ?? m[2]).sort()

test('every locale has the same message keys as the US', () => {
  const us = flatten(load('us'))
  for (const locale of LOCALE_CODES) {
    const other = flatten(load(locale))
    assert.deepEqual([...other.keys()].sort(), [...us.keys()].sort(), locale)
  }
})

test('every message keeps the US placeholders', () => {
  const us = flatten(load('us'))
  for (const locale of LOCALE_CODES) {
    for (const [key, text] of flatten(load(locale))) {
      assert.deepEqual(placeholders(text), placeholders(us.get(key) ?? ''), `${locale} ${key}`)
    }
  }
})

test('the Canada site uses Canadian spelling', () => {
  const ca = [...flatten(load('ca')).values()].join('\n')
  for (const us of [/\bcolor/i, /\bcenter/i, /\bfavorite/i, /\blabor\b/i, /\bcatalog\b/i]) {
    assert.doesNotMatch(ca, us)
  }
})

test('the 404 title is the same on every site (its metadata is static, see not-found.tsx)', () => {
  const titles = new Set(LOCALE_CODES.map((l) => flatten(load(l)).get('notFound.metaTitle')))
  assert.equal(titles.size, 1)
})
