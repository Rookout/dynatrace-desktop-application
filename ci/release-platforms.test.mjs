// Run with: node --test ci/release-platforms.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getBuilderFlags, getPlatforms, validate } from './release-platforms.mjs'

const pkg = (version, releasePlatforms) => ({ version, releasePlatforms })
const declare = (version, platforms) => pkg(version, { version, platforms })

test('valid declaration for the current version has no problems', () => {
  assert.deepEqual(validate(declare('1.3.12', ['mac', 'win', 'linux'])), [])
})

test('missing declaration fails and explains what to add', () => {
  const [problem] = validate(pkg('1.3.12', undefined))
  assert.match(problem, /no "releasePlatforms" for version 1\.3\.12/)
  assert.match(problem, /"platforms"/)
})

test('a declaration left over from the previous version fails', () => {
  const problems = validate(pkg('1.3.12', { version: '1.3.11', platforms: ['mac', 'linux'] }))
  assert.equal(problems.length, 1)
  assert.match(problems[0], /"1\.3\.11".*"1\.3\.12"/)
})

test('empty, unknown and duplicate platforms fail', () => {
  assert.equal(validate(declare('1.0.0', [])).length, 1)
  assert.match(validate(declare('1.0.0', ['mac', 'windows']))[0], /unknown values: windows/)
  assert.match(validate(declare('1.0.0', ['mac', 'mac']))[0], /duplicate/)
  assert.equal(validate(pkg('1.0.0', { version: '1.0.0' })).length, 1)
  assert.equal(validate(pkg('1.0.0', ['mac'])).length, 1)
})

test('flags only contain the declared platforms, in a fixed order, and always both architectures', () => {
  assert.equal(getBuilderFlags(declare('1.0.0', ['mac', 'win', 'linux'])).join(' '), '--mac --win --linux --arm64 --x64')
  assert.equal(getBuilderFlags(declare('1.0.0', ['linux', 'mac'])).join(' '), '--mac --linux --arm64 --x64')
})

test('a platform that is not declared is not released', () => {
  assert.deepEqual(getPlatforms(declare('1.0.0', ['mac', 'linux'])), ['mac', 'linux'])
})

test('getPlatforms refuses to guess when the declaration is invalid', () => {
  assert.throws(() => getPlatforms(pkg('1.0.1', { version: '1.0.0', platforms: ['mac'] })), /1\.0\.0/)
})
