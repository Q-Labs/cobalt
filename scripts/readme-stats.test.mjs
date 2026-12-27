// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { countComponents, replaceStats } from './readme-stats.mjs'

const counts = { typography: 1, atoms: 2, molecules: 3, organisms: 4, templates: 5 }

describe('countComponents', () => {
  let src

  const touch = (path) => {
    mkdirSync(dirname(join(src, path)), { recursive: true })
    writeFileSync(join(src, path), '')
  }

  beforeEach(() => {
    src = mkdtempSync(join(tmpdir(), 'readme-stats-'))
  })
  afterEach(() => rmSync(src, { recursive: true }))

  it('counts component files, not their tests, stories, styles or index', () => {
    touch('atoms/Button/Button.tsx')
    touch('atoms/Button/Button.test.tsx')
    touch('atoms/Button/Button.stories.tsx')
    touch('atoms/Button/Button.module.css')
    touch('atoms/Button/index.ts')
    touch('atoms/Tag/Tag.tsx')
    expect(countComponents(src, 'atoms')).toBe(2)
  })

  it('counts files that sit directly in the level folder', () => {
    touch('typography/Display.tsx')
    expect(countComponents(src, 'typography')).toBe(1)
  })
})

describe('replaceStats', () => {
  const readme = 'before\n<!-- STATS:START -->\nold\n<!-- STATS:END -->\nafter\n'

  it('rewrites only the block between the markers', () => {
    const result = replaceStats(readme, { version: '1.2.3', counts })
    expect(result).toMatch(/^before\n<!-- STATS:START -->\n/)
    expect(result).toMatch(/\n<!-- STATS:END -->\nafter\n$/)
    expect(result).not.toContain('old')
  })

  it('reports the version, each level and the total', () => {
    const result = replaceStats(readme, { version: '1.2.3', counts })
    expect(result).toContain('| Version | `v1.2.3` |')
    expect(result).toContain('| Total components | 15 |')
    expect(result).toContain('| Typography | 1 |')
    expect(result).toContain('| Templates | 5 |')
  })

  it('gives the same result when run twice', () => {
    const once = replaceStats(readme, { version: '1.2.3', counts })
    expect(replaceStats(once, { version: '1.2.3', counts })).toBe(once)
  })

  it('fails when the markers are missing, instead of silently doing nothing', () => {
    expect(() => replaceStats('no markers', { version: '1.2.3', counts })).toThrow('STATS')
  })
})
