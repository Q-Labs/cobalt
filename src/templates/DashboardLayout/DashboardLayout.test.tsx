import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import DashboardLayout from './DashboardLayout'

const css = readFileSync(resolve(__dirname, 'DashboardLayout.module.css'), 'utf8')

describe('DashboardLayout', () => {
  it('renders sidebar, topbar, and main content', () => {
    render(
      <DashboardLayout
        sidebar={<nav data-testid="sidebar" />}
        topbar={<div data-testid="topbar" />}
      >
        <div data-testid="main">Content</div>
      </DashboardLayout>
    )
    expect(screen.getByTestId('sidebar')).toBeInTheDocument()
    expect(screen.getByTestId('topbar')).toBeInTheDocument()
    expect(screen.getByTestId('main')).toBeInTheDocument()
  })

  it('forwards className', () => {
    const { container } = render(
      <DashboardLayout sidebar={<nav />} topbar={<div />} className="extra">
        <span />
      </DashboardLayout>
    )
    expect(container.firstChild).toHaveClass('layout', 'extra')
  })

  it('keeps the sidebar at every width by default, so an existing app never loses its navigation', () => {
    const { container } = render(<DashboardLayout sidebar={<nav />} topbar={<div />} />)
    expect(container.firstChild).toHaveAttribute('data-sidebar-from', 'always')
  })

  it('shows the sidebar from 720px when tabs replace it on phones', () => {
    const { container } = render(<DashboardLayout sidebar={<nav />} topbar={<div />} tabs={<div />} />)
    expect(container.firstChild).toHaveAttribute('data-sidebar-from', 'tablet')
  })

  it('shows the sidebar from 720px without tabs when asked to', () => {
    const { container } = render(<DashboardLayout sidebar={<nav />} topbar={<div />} sidebarFrom="tablet" />)
    expect(container.firstChild).toHaveAttribute('data-sidebar-from', 'tablet')
  })

  it('can hold the sidebar back until 1100px', () => {
    const { container } = render(<DashboardLayout sidebar={<nav />} topbar={<div />} sidebarFrom="desktop" />)
    expect(container.firstChild).toHaveAttribute('data-sidebar-from', 'desktop')
  })

  it('puts the sidebar in a slot that narrow widths can hide', () => {
    render(<DashboardLayout sidebar={<nav data-testid="sidebar" />} topbar={<div />} />)
    expect(screen.getByTestId('sidebar').parentElement).toHaveClass('sidebarSlot')
  })

  it('renders tabs in the header, under the topbar', () => {
    render(
      <DashboardLayout sidebar={<nav />} topbar={<div data-testid="topbar" />} tabs={<div data-testid="tabs" />} />
    )
    const header = screen.getByTestId('topbar').parentElement!
    expect(header).toHaveClass('header')
    expect(header.lastChild).toBe(screen.getByTestId('tabs'))
  })

  it('renders a bottom bar after the content', () => {
    render(
      <DashboardLayout sidebar={<nav />} topbar={<div />} bottomBar={<button>Save</button>}>
        <p>Body</p>
      </DashboardLayout>
    )
    const bar = screen.getByRole('button', { name: 'Save' }).parentElement!
    expect(bar).toHaveClass('bottomBar')
    expect(bar.previousElementSibling).toHaveClass('content')
  })

  it('renders no bottom bar slot when none is given', () => {
    const { container } = render(<DashboardLayout sidebar={<nav />} topbar={<div />} />)
    expect(container.querySelector('.bottomBar')).toBeNull()
    expect(container.querySelector('.main')).toHaveAttribute('data-has-bar', 'false')
  })

  it('marks the main column when a bottom bar is present', () => {
    const { container } = render(<DashboardLayout sidebar={<nav />} topbar={<div />} bottomBar={<span />} />)
    expect(container.querySelector('.main')).toHaveAttribute('data-has-bar', 'true')
  })

  it('forwards contentProps to the scrolling content region', () => {
    render(
      <DashboardLayout
        sidebar={<nav />}
        topbar={<div />}
        contentProps={{ id: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-1', className: 'mine' }}
      >
        <p>Body</p>
      </DashboardLayout>
    )
    const panel = screen.getByRole('tabpanel')
    expect(panel).toHaveAttribute('id', 'panel')
    expect(panel).toHaveClass('content', 'mine')
  })

  describe('stylesheet', () => {
    it('switches layout at 720px and 1100px', () => {
      expect(css).toMatch(/@media \(max-width: 719\.98px\)/)
      expect(css).toMatch(/@media \(max-width: 1099\.98px\)/)
    })

    it('hides the sidebar only for a layout that opted in', () => {
      const hidden = [...css.matchAll(/^\s*([^\n{]*\.sidebarSlot)\s*\{\s*display: none/gm)].map((match) => match[1])
      expect(hidden).toEqual([
        ".layout[data-sidebar-from='tablet'] > .sidebarSlot",
        ".layout[data-sidebar-from='desktop'] > .sidebarSlot",
      ])
    })

    it('clears the notch and the home indicator', () => {
      expect(css).toContain('env(safe-area-inset-top')
      expect(css).toContain('env(safe-area-inset-bottom')
    })

    it('sizes the shell with dynamic viewport units', () => {
      expect(css).toContain('100dvh')
    })

    it('sizes the Sidebar to the same dynamic height, so its footer is never clipped', () => {
      const sidebarCss = readFileSync(resolve(__dirname, '../../organisms/Sidebar/Sidebar.module.css'), 'utf8')
      expect(sidebarCss).toMatch(/height:\s*100vh;\s*height:\s*100dvh;/)
    })
  })
})
