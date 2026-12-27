import type React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import TabStrip from './TabStrip'

const tabs = [
  { value: 'bookings', label: 'Bookings', count: 4 },
  { value: 'arrivals', label: 'Arrivals' },
  { value: 'readiness', label: 'Readiness', disabled: true },
  { value: 'money', label: 'Money' },
]

describe('TabStrip', () => {
  it('renders a labelled tablist with one tab per item', () => {
    render(<TabStrip aria-label="Trip sections" tabs={tabs} value="bookings" onChange={() => {}} />)
    expect(screen.getByRole('tablist', { name: 'Trip sections' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(4)
  })

  it('marks only the selected tab and makes it the single tab stop', () => {
    render(<TabStrip aria-label="t" tabs={tabs} value="arrivals" onChange={() => {}} />)
    const arrivals = screen.getByRole('tab', { name: 'Arrivals' })
    expect(arrivals).toHaveAttribute('aria-selected', 'true')
    expect(arrivals).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: /Bookings/ })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tab', { name: /Bookings/ })).toHaveAttribute('tabindex', '-1')
  })

  it('shows a count beside the label', () => {
    render(<TabStrip aria-label="t" tabs={tabs} value="bookings" onChange={() => {}} />)
    expect(screen.getByRole('tab', { name: 'Bookings 4' })).toBeInTheDocument()
  })

  it('calls onChange when a tab is clicked', async () => {
    const onChange = vi.fn()
    render(<TabStrip aria-label="t" tabs={tabs} value="bookings" onChange={onChange} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Money' }))
    expect(onChange).toHaveBeenCalledWith('money')
  })

  it('moves focus and selection with the arrow keys, skipping disabled tabs and wrapping', async () => {
    const onChange = vi.fn()
    render(<TabStrip aria-label="t" tabs={tabs} value="arrivals" onChange={onChange} />)
    screen.getByRole('tab', { name: 'Arrivals' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Money' })).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('money')
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: /Bookings/ })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Money' })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Arrivals' })).toHaveFocus()
  })

  it('jumps to the first and last enabled tab with Home and End', async () => {
    const onChange = vi.fn()
    render(<TabStrip aria-label="t" tabs={tabs} value="arrivals" onChange={onChange} />)
    screen.getByRole('tab', { name: 'Arrivals' }).focus()
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Money' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: /Bookings/ })).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('bookings')
  })

  it('ignores other keys', async () => {
    const onChange = vi.fn()
    render(<TabStrip aria-label="t" tabs={tabs} value="arrivals" onChange={onChange} />)
    screen.getByRole('tab', { name: 'Arrivals' }).focus()
    await userEvent.keyboard('a')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('tab', { name: 'Arrivals' })).toHaveFocus()
  })

  it('makes the first enabled tab the tab stop when the value matches no enabled tab', () => {
    render(<TabStrip aria-label="t" tabs={tabs} value="readiness" onChange={() => {}} />)
    expect(screen.getByRole('tab', { name: /Bookings/ })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'Readiness' })).toBeDisabled()
  })

  it('links each tab to its panel when panelId is given', () => {
    render(<TabStrip aria-label="t" tabs={tabs} value="bookings" onChange={() => {}} idPrefix="trip" panelId="trip-panel" />)
    const tab = screen.getByRole('tab', { name: /Bookings/ })
    expect(tab).toHaveAttribute('id', 'trip-tab-bookings')
    expect(tab).toHaveAttribute('aria-controls', 'trip-panel')
  })

  it('gives two strips without idPrefix different tab ids', () => {
    render(
      <>
        <TabStrip aria-label="one" tabs={tabs} value="bookings" onChange={() => {}} />
        <TabStrip aria-label="two" tabs={tabs} value="bookings" onChange={() => {}} />
      </>
    )
    const [a, b] = screen.getAllByRole('tab', { name: 'Arrivals' })
    expect(a.id).toBeTruthy()
    expect(a.id).not.toBe(b.id)
  })

  it('runs the consumer onKeyDown first and respects preventDefault', async () => {
    const onChange = vi.fn()
    const onKeyDown = vi.fn((e: React.KeyboardEvent) => e.preventDefault())
    render(<TabStrip aria-label="t" tabs={tabs} value="arrivals" onChange={onChange} onKeyDown={onKeyDown} />)
    screen.getByRole('tab', { name: 'Arrivals' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onKeyDown).toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('forwards className and extra props', () => {
    render(<TabStrip aria-label="t" tabs={tabs} value="bookings" onChange={() => {}} className="extra" data-testid="strip" />)
    expect(screen.getByTestId('strip')).toHaveClass('strip', 'extra')
  })

  it('renders nothing focusable when every tab is disabled', () => {
    render(<TabStrip aria-label="t" tabs={[{ value: 'a', label: 'A', disabled: true }]} value="a" onChange={() => {}} />)
    expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute('tabindex', '-1')
  })
})
