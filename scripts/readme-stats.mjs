#!/usr/bin/env node
/**
 * Rewrites the stats table in README.md from package.json and the component folders.
 *
 * Runs as part of `npm run version-packages`, so the PR that bumps the version carries the new table.
 * It is not a workflow that commits to `main`, because `main` only accepts pull requests (#62).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const LEVELS = ['typography', 'atoms', 'molecules', 'organisms', 'templates']
const BLOCK = /<!-- STATS:START -->[\s\S]*?<!-- STATS:END -->/

/** Counts the component files in one level, leaving out tests and stories. */
export const countComponents = (src, level) =>
  readdirSync(join(src, level), { recursive: true }).filter(
    (file) => file.endsWith('.tsx') && !/\.(test|stories)\.tsx$/.test(file),
  ).length

/** Returns the README with a fresh stats block. Throws when the markers are missing. */
export const replaceStats = (readme, { version, counts }) => {
  if (!BLOCK.test(readme)) throw new Error('README.md has no STATS:START / STATS:END block')
  const total = LEVELS.reduce((sum, level) => sum + counts[level], 0)
  const rows = [
    ['Version', `\`v${version}\``],
    ['Total components', total],
    ...LEVELS.map((level) => [level[0].toUpperCase() + level.slice(1), counts[level]]),
    // CI fails below 100%, so this is a rule rather than a measurement.
    ['Test coverage', '100%'],
  ]
  const block = [
    '<!-- STATS:START -->',
    '| Metric | Value |',
    '|---|---|',
    ...rows.map(([metric, value]) => `| ${metric} | ${value} |`),
    '<!-- STATS:END -->',
  ].join('\n')
  return readme.replace(BLOCK, () => block)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(import.meta.dirname, '..')
  const readmePath = join(root, 'README.md')
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const counts = Object.fromEntries(
    LEVELS.map((level) => [level, countComponents(join(root, 'src'), level)]),
  )
  writeFileSync(readmePath, replaceStats(readFileSync(readmePath, 'utf8'), { version, counts }))
  console.log(`README stats updated for v${version}`)
}
