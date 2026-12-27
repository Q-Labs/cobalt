import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { createRef, useState } from 'react'
import Checkbox from './Checkbox'

describe('Checkbox', () => {
  it('renders a native checkbox named by its label', () => {
    render(<Checkbox label="Ana" />)
    expect(screen.getByRole('checkbox', { name: 'Ana' })).toBeInTheDocument()
  })

  it('ticks and unticks when the row text is tapped, not just the box', async () => {
    const onChange = vi.fn()
    render(<Checkbox label="Ana" description="Pays her share" onChange={onChange} />)
    const box = screen.getByRole('checkbox')
    await userEvent.click(screen.getByText('Pays her share'))
    expect(box).toBeChecked()
    await userEvent.click(screen.getByText('Ana'))
    expect(box).not.toBeChecked()
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('wraps the whole row in the label so the row is the target', () => {
    render(<Checkbox label="Ana" />)
    const row = screen.getByRole('checkbox').closest('label')
    expect(row).toHaveClass('row')
  })

  it('describes the checkbox with its description', () => {
    render(<Checkbox label="Ana" description="Pays her share" />)
    expect(screen.getByRole('checkbox')).toHaveAccessibleDescription('Pays her share')
  })

  it('has no description when none is given', () => {
    render(<Checkbox label="Ana" />)
    expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-describedby')
  })

  it('works controlled', async () => {
    function Controlled() {
      const [on, setOn] = useState(true)
      return <Checkbox label="Ana" checked={on} onChange={(e) => setOn(e.target.checked)} />
    }
    render(<Controlled />)
    const box = screen.getByRole('checkbox')
    expect(box).toBeChecked()
    await userEvent.click(box)
    expect(box).not.toBeChecked()
  })

  it('toggles with the space bar', async () => {
    render(<Checkbox label="Ana" />)
    screen.getByRole('checkbox').focus()
    await userEvent.keyboard(' ')
    expect(screen.getByRole('checkbox')).toBeChecked()
  })

  it('does not change when disabled', async () => {
    render(<Checkbox label="Ana" disabled />)
    await userEvent.click(screen.getByText('Ana'))
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(screen.getByRole('checkbox').closest('label')).toHaveClass('row--disabled')
  })

  it('forwards className to the row and other props to the input', () => {
    render(<Checkbox label="Ana" className="extra" name="travelers" value="ana" />)
    const box = screen.getByRole('checkbox')
    expect(box).toHaveAttribute('name', 'travelers')
    expect(box.closest('label')).toHaveClass('extra')
  })
  it('forwards a ref to the input, for form libraries', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Checkbox label="Ana" ref={ref} />)
    expect(ref.current).toBe(screen.getByRole('checkbox'))
  })
})
