// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { compareVersions, findProblem, isShippedFile, shippedFieldsChanged } from './check-version.mjs'

describe('compareVersions', () => {
  it.each([
    ['0.5.0', '0.4.0', 1],
    ['0.4.0', '0.4.0', 0],
    ['0.3.9', '0.4.0', -1],
    ['0.10.0', '0.9.0', 1],
    ['1.0.0', '0.99.99', 1],
    ['0.4.1', '0.4.0', 1],
  ])('%s against %s gives %i', (a, b, expected) => {
    expect(Math.sign(compareVersions(a, b))).toBe(expected)
  })

  it.each(['0.5', 'v0.5.0', '0.5.0-beta.1', undefined])('rejects %s', (version) => {
    expect(() => compareVersions(version, '0.4.0')).toThrow('x.y.z')
  })
})

describe('isShippedFile', () => {
  it.each([
    'src/atoms/Button/Button.tsx',
    'src/atoms/Button/Button.module.css',
    'src/tokens/index.css',
    'src/index.ts',
    'vite.config.ts',
    'scripts/build-css-bundle.mjs',
  ])('%s ships', (file) => {
    expect(isShippedFile(file)).toBe(true)
  })

  it.each([
    'src/atoms/Button/Button.test.tsx',
    'src/atoms/Button/Button.stories.tsx',
    'src/test-setup.ts',
    'README.md',
    'package.json',
    'scripts/check-version.mjs',
    '.github/workflows/ci.yml',
    'examples/src/Button.tsx',
  ])('%s does not ship', (file) => {
    expect(isShippedFile(file)).toBe(false)
  })
})

describe('shippedFieldsChanged', () => {
  const pkg = { version: '0.4.0', scripts: { a: '1' }, devDependencies: { b: '1' }, exports: { c: '1' } }

  it('ignores version, scripts and devDependencies', () => {
    expect(shippedFieldsChanged(pkg, { ...pkg, version: '0.5.0', scripts: {}, devDependencies: {} })).toBe(false)
  })

  it('notices a changed, added or removed field', () => {
    expect(shippedFieldsChanged(pkg, { ...pkg, exports: { c: '2' } })).toBe(true)
    expect(shippedFieldsChanged(pkg, { ...pkg, dependencies: { d: '1' } })).toBe(true)
    expect(shippedFieldsChanged({ ...pkg, main: 'x' }, pkg)).toBe(true)
  })
})

describe('findProblem', () => {
  const release = {
    baseVersion: '0.4.0',
    version: '0.5.0',
    shipped: ['src/index.ts'],
    changelog: '# @q-labs/cobalt\n\n## 0.5.0\n\n## 0.4.0\n',
    pendingChangesets: [],
  }

  it('passes a newer version with a changelog entry', () => {
    expect(findProblem(release)).toBeNull()
  })

  it('fails the current version when shipped files changed, and names them', () => {
    const problem = findProblem({ ...release, version: '0.4.0' })
    expect(problem).toContain('0.4.0 is already on the base branch')
    expect(problem).toContain('src/index.ts')
    expect(problem).toContain('npm run version-packages')
  })

  it('passes the current version when nothing shipped changed', () => {
    expect(findProblem({ ...release, version: '0.4.0', shipped: [] })).toBeNull()
  })

  it('fails an older version, even when nothing shipped changed', () => {
    expect(findProblem({ ...release, version: '0.3.0', shipped: [] })).toContain('older')
  })

  it('fails a new version with no changelog entry', () => {
    expect(findProblem({ ...release, changelog: '## 0.4.0\n' })).toContain('CHANGELOG.md')
  })

  it('does not take a longer version for the changelog entry', () => {
    expect(findProblem({ ...release, changelog: '## 0.5.01\n### 0.5.0\n' })).toContain('CHANGELOG.md')
  })

  it('fails a leftover changeset', () => {
    const problem = findProblem({ ...release, pendingChangesets: ['.changeset/fuzzy-cat.md'] })
    expect(problem).toContain('.changeset/fuzzy-cat.md')
    expect(problem).toContain('npm run version-packages')
  })
})
