import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/*
 * Touch layouts (under 1100px): controls are 44px tall or more, and fields use 16px
 * text so iOS Safari does not zoom the page when one takes focus. jsdom applies no
 * media queries, so these read each stylesheet's touch block.
 */
const touchBlock = (component: string) => {
  const css = readFileSync(resolve(__dirname, `../atoms/${component}/${component}.module.css`), 'utf8')
  const start = css.indexOf('@media (max-width: 1099.98px)')
  expect(start, `${component} has a touch-layout block`).toBeGreaterThanOrEqual(0)
  return css.slice(start, css.indexOf('\n}', start))
}

describe('touch sizes under 1100px (#42)', () => {
  it('makes the default Button 44px tall', () => {
    expect(touchBlock('Button')).toMatch(/\.btn--md\s*\{[^}]*height:\s*44px/)
  })

  it('gives the small Button a 44px hit area without changing how it looks', () => {
    // A fixed 44px box centred on the button, so the 1px border can't shrink it.
    expect(touchBlock('Button')).toMatch(/\.btn--sm::after\s*\{[^}]*height:\s*44px[^}]*translateY\(-50%\)/)
  })

  it.each(['Input', 'Select'])('makes %s 44px tall with 16px text', (component) => {
    const block = touchBlock(component)
    expect(block).toMatch(/height:\s*44px/)
    expect(block).toMatch(/font-size:\s*var\(--text-base\)/)
  })

  it('gives Textarea 16px text', () => {
    expect(touchBlock('Textarea')).toMatch(/font-size:\s*var\(--text-base\)/)
  })
})
