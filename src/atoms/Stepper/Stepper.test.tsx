import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import Stepper from './Stepper'

describe('Stepper', () => {
  it('is a group named by its label, with two named buttons', () => {
    render(<Stepper label="Shares for Ana" defaultValue={1} />)
    expect(screen.getByRole('group', { name: 'Shares for Ana' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'One fewer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'One more' })).toBeInTheDocument()
  })

  it('shows the value in a live output so changes are read out', () => {
    render(<Stepper label="Shares" defaultValue={2} />)
    const output = screen.getByRole('status')
    expect(output.tagName).toBe('OUTPUT')
    expect(output).toHaveAttribute('aria-live', 'polite')
    expect(output).toHaveTextContent('2')
  })

  it('counts up and down uncontrolled, and reports each change', async () => {
    const onChange = vi.fn()
    render(<Stepper label="Shares" defaultValue={1} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'One more' }))
    expect(screen.getByRole('status')).toHaveTextContent('2')
    await userEvent.click(screen.getByRole('button', { name: 'One fewer' }))
    expect(screen.getByRole('status')).toHaveTextContent('1')
    expect(onChange.mock.calls).toEqual([[2], [1]])
  })

  it('starts at min when no value is given', () => {
    render(<Stepper label="Shares" min={1} />)
    expect(screen.getByRole('status')).toHaveTextContent('1')
  })

  it('works with the keyboard', async () => {
    render(<Stepper label="Shares" defaultValue={0} />)
    screen.getByRole('button', { name: 'One more' }).focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    expect(screen.getByRole('status')).toHaveTextContent('2')
  })

  it('stops at min and max by disabling the button', async () => {
    render(<Stepper label="Shares" defaultValue={1} min={0} max={2} />)
    await userEvent.click(screen.getByRole('button', { name: 'One more' }))
    expect(screen.getByRole('button', { name: 'One more' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'One fewer' }))
    await userEvent.click(screen.getByRole('button', { name: 'One fewer' }))
    expect(screen.getByRole('status')).toHaveTextContent('0')
    expect(screen.getByRole('button', { name: 'One fewer' })).toBeDisabled()
  })

  it('moves by step', async () => {
    render(<Stepper label="Shares" defaultValue={0} step={5} />)
    await userEvent.click(screen.getByRole('button', { name: 'One more' }))
    expect(screen.getByRole('status')).toHaveTextContent('5')
  })

  it('reaches a fractional max exactly, without float drift', async () => {
    const onChange = vi.fn()
    render(<Stepper label="Hours" defaultValue={0} min={0} max={0.3} step={0.1} onChange={onChange} />)
    const more = screen.getByRole('button', { name: 'One more' })
    await userEvent.click(more)
    await userEvent.click(more)
    await userEvent.click(more)
    expect(screen.getByRole('status')).toHaveTextContent('0.3')
    expect(onChange).toHaveBeenLastCalledWith(0.3)
    expect(more).toBeDisabled()
  })

  it('keeps tiny steps written in exponent form, such as 1e-7', async () => {
    render(<Stepper label="Rate" defaultValue={0} step={0.0000001} />)
    await userEvent.click(screen.getByRole('button', { name: 'One more' }))
    expect(screen.getByRole('status')).toHaveTextContent('1e-7')
  })

  it('works controlled', async () => {
    function Controlled() {
      const [n, setN] = useState(3)
      return <Stepper label="Shares" value={n} onChange={setN} />
    }
    render(<Controlled />)
    await userEvent.click(screen.getByRole('button', { name: 'One more' }))
    expect(screen.getByRole('status')).toHaveTextContent('4')
  })

  it('stays put when controlled and the parent ignores the change', async () => {
    render(<Stepper label="Shares" value={3} />)
    await userEvent.click(screen.getByRole('button', { name: 'One more' }))
    expect(screen.getByRole('status')).toHaveTextContent('3')
  })

  it('accepts other button labels, for other languages or units', () => {
    render(<Stepper label="Nights" defaultValue={2} decrementLabel="One night fewer" incrementLabel="One night more" />)
    expect(screen.getByRole('button', { name: 'One night more' })).toBeInTheDocument()
  })

  it('disables both buttons when disabled', () => {
    render(<Stepper label="Shares" defaultValue={1} disabled />)
    expect(screen.getByRole('button', { name: 'One more' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'One fewer' })).toBeDisabled()
  })

  it('forwards className and other props', () => {
    render(<Stepper label="Shares" className="extra" data-testid="stepper" />)
    expect(screen.getByTestId('stepper')).toHaveClass('stepper', 'extra')
  })
})
