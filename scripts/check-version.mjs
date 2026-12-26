#!/usr/bin/env node
/**
 * Fails when this branch would release under a version that is not newer than the base branch's.
 *
 * Usage: node scripts/check-version.mjs [base ref, default origin/main]
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const BUILD_FILES = ['vite.config.ts', 'scripts/build-css-bundle.mjs']
const UNSHIPPED_SOURCE = /\.(test|stories)\.tsx?$|^src\/test-setup\.ts$/
const UNSHIPPED_FIELDS = ['version', 'scripts', 'devDependencies']

const BUMP = 'npx changeset && npm run version-packages'

const parse = (version) => {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`Version "${version}" is not in x.y.z form`)
  return version.split('.').map(Number)
}

/** Positive when `a` is newer than `b`, negative when older, 0 when equal. */
export const compareVersions = (a, b) => {
  const [left, right] = [parse(a), parse(b)]
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2]
}

/** True for files that end up in, or shape, the published package. package.json is compared by field. */
export const isShippedFile = (file) =>
  BUILD_FILES.includes(file) || (file.startsWith('src/') && !UNSHIPPED_SOURCE.test(file))

/** True when package.json changed in a way that consumers can see. */
export const shippedFieldsChanged = (before, after) =>
  Object.keys({ ...before, ...after }).some(
    (field) => !UNSHIPPED_FIELDS.includes(field) && !isDeepStrictEqual(before[field], after[field]),
  )

/** Returns what is wrong and how to fix it, or null when the version is fine. */
export const findProblem = ({ baseVersion, version, shipped, changelog, pendingChangesets }) => {
  if (pendingChangesets.length > 0) {
    return `Changesets not applied yet: ${pendingChangesets.join(', ')}\nRun: npm run version-packages`
  }
  const difference = compareVersions(version, baseVersion)
  if (difference < 0) {
    return `Version ${version} is older than ${baseVersion} on the base branch.\nMerge the base branch, keep its version and CHANGELOG.md, then bump again: ${BUMP}`
  }
  if (difference === 0) {
    if (shipped.length === 0) return null
    return `Version ${version} is already on the base branch, but these shipped files changed:\n${shipped.map((file) => `  ${file}`).join('\n')}\nRun: ${BUMP}`
  }
  if (!changelog.split(/\r?\n/).includes(`## ${version}`)) {
    return `CHANGELOG.md has no "## ${version}" entry.\nBump with Changesets instead of by hand: ${BUMP}`
  }
  return null
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(import.meta.dirname, '..')
  const base = process.argv[2] ?? 'origin/main'
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  const packageAt = (ref) => JSON.parse(git('show', `${ref}:package.json`))

  const forkPoint = git('merge-base', base, 'HEAD')
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  // --no-renames lists both sides, so moving a file out of src/ still counts as a change to src/.
  const shipped = git('diff', '--name-only', '--no-renames', forkPoint).split('\n').filter(isShippedFile)
  if (shippedFieldsChanged(packageAt(forkPoint), pkg)) shipped.push('package.json')

  const baseVersion = packageAt(base).version
  const problem = findProblem({
    baseVersion,
    version: pkg.version,
    shipped,
    changelog: readFileSync(join(root, 'CHANGELOG.md'), 'utf8'),
    pendingChangesets: readdirSync(join(root, '.changeset'))
      .filter((file) => file.endsWith('.md') && file !== 'README.md')
      .map((file) => `.changeset/${file}`),
  })
  if (problem) {
    console.error(problem)
    process.exit(1)
  }
  console.log(
    pkg.version === baseVersion
      ? `Nothing shipped changed, so ${pkg.version} stays.`
      : `Version ${baseVersion} → ${pkg.version}.`,
  )
}
