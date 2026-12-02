import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bump } from './index.js'

test('feat is a minor bump', () => {
  assert.equal(bump('feat: add a thing'), 'minor')
})

test('fix is a patch bump', () => {
  assert.equal(bump('fix: correct a thing'), 'patch')
})

test('! is a major bump', () => {
  assert.equal(bump('feat!: drop Node 20'), 'major')
  assert.equal(bump('refactor(api)!: rename everything'), 'major')
})

test('scopes are allowed', () => {
  assert.equal(bump('fix(parser): handle empty input'), 'patch')
})

test('other types do not release', () => {
  assert.equal(bump('docs: fix typo'), null)
  assert.equal(bump('chore: update deps'), null)
})

test('non-conventional titles return null', () => {
  assert.equal(bump('Update README.md'), null)
})
