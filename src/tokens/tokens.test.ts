import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/*
 * Reads the token stylesheet, resolves each theme's semantic tokens down to colours,
 * and measures WCAG contrast. Translucent colours are laid over the background they sit on.
 */
const css = readFileSync(resolve(__dirname, 'index.css'), 'utf8')

const block = (selector: string) => {
  const start = css.indexOf(selector)
  return css.slice(start, css.indexOf('\n}', start))
}
const declarations = (text: string) =>
  Object.fromEntries([...text.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))

const primitives = declarations(block(':root {'))
const themes = {
  dark: { ...primitives, ...declarations(block(':root,\n[data-theme="dark"]')) },
  light: { ...primitives, ...declarations(block('[data-theme="light"] {')) },
}
type Theme = keyof typeof themes

type RGBA = [number, number, number, number]

const value = (theme: Theme, token: string): string => {
  const raw = themes[theme][token]
  if (raw === undefined) throw new Error(`${token} is not defined in the ${theme} theme`)
  const ref = raw.match(/^var\((--[\w-]+)\)$/)
  return ref ? value(theme, ref[1]) : raw
}

const parse = (color: string): RGBA => {
  const hex = color.match(/^#([0-9a-f]{6})$/i)
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1) as RGBA
  const [r, g, b, a] = color.match(/[\d.]+/g)!.map(Number)
  return [r, g, b, a]
}

const over = (top: RGBA, bottom: RGBA): RGBA =>
  [0, 1, 2].map((i) => top[i] * top[3] + bottom[i] * (1 - top[3])).concat(1) as RGBA

const luminance = ([r, g, b]: RGBA) => {
  const c = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

/** Contrast of `fg` on `bg`, where `bg` may itself be a tint laid over `base`. */
const contrast = (theme: Theme, fg: string, bg: string, base = '--bg-base') => {
  const back = over(parse(value(theme, bg)), parse(value(theme, base)))
  const [l1, l2] = [luminance(over(parse(value(theme, fg)), back)), luminance(back)].sort((a, b) => b - a)
  return (l1 + 0.05) / (l2 + 0.05)
}

describe('token contrast helper', () => {
  it('matches known WCAG ratios', () => {
    expect(contrast('light', '--text-primary', '--bg-surface')).toBeCloseTo(19.4, 0)
  })

  it('names a missing token', () => {
    expect(() => value('dark', '--nope')).toThrow('--nope is not defined in the dark theme')
  })
})

const surfaces = ['--bg-base', '--bg-surface', '--bg-raised']
const statuses = ['--status-active', '--status-warning', '--status-danger', '--status-info', '--status-neutral']

describe('warm tokens (happening now)', () => {
  describe.each(['dark', 'light'] as const)('%s theme', (theme) => {
    it.each(['--warm-default', '--warm-text', '--warm-subtle', '--text-on-warm'])('defines %s', (token) => {
      expect(themes[theme][token]).toBeDefined()
    })

    it.each(surfaces)('warm text is 4.5:1 or better on %s', (surface) => {
      expect(contrast(theme, '--warm-text', surface)).toBeGreaterThanOrEqual(4.5)
    })

    it('warm text is 4.5:1 or better on the warm tint', () => {
      expect(contrast(theme, '--warm-text', '--warm-subtle', '--bg-surface')).toBeGreaterThanOrEqual(4.5)
    })

    it('text on a warm fill is 4.5:1 or better', () => {
      expect(contrast(theme, '--text-on-warm', '--warm-default')).toBeGreaterThanOrEqual(4.5)
    })
  })

  it('says warm means happening now and is never a warning', () => {
    expect(css).toMatch(/warm[^\n]*happening now/i)
    expect(css).toMatch(/never[^\n]*warning/i)
  })
})

describe('text contrast (#18)', () => {
  describe.each(['dark', 'light'] as const)('%s theme', (theme) => {
    it.each(surfaces)('tertiary text is 4.5:1 or better on %s', (surface) => {
      expect(contrast(theme, '--text-tertiary', surface)).toBeGreaterThanOrEqual(4.5)
    })

    it.each(statuses.flatMap((status) => surfaces.map((surface) => [status, surface])))('%s text is 4.5:1 or better on %s', (status, surface) => {
      expect(contrast(theme, status, surface)).toBeGreaterThanOrEqual(4.5)
    })
  })
})
