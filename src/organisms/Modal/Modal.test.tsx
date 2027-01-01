import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, it, expect, vi, afterEach } from 'vitest'
import Modal from './Modal'

/**
 * What the browser does on Escape or Android's back gesture: ask the top dialog, and close it unless the page says no.
 * After one refusal it can ask with an event that can't be cancelled, so it closes regardless.
 */
const dismiss = (cancelable = true, dialog = Array.from(document.querySelectorAll('dialog')).pop()!) => {
  if (fireEvent(dialog, createEvent('cancel', dialog, { cancelable, bubbles: false }))) {
    dialog.close()
    fireEvent(dialog, new Event('close'))
  }
}

afterEach(() => {
  document.body.style.overflow = ''
  document.documentElement.removeAttribute('data-theme')
})

describe('Modal', () => {
  it('renders nothing when closed', () => {
    render(<Modal open={false} onClose={vi.fn()} title="Add to Holiday 2026" />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens a native modal dialog labelled by its title, in a portal on document.body', () => {
    const { container } = render(<Modal open onClose={vi.fn()} title="Add to Holiday 2026" />)
    const dialog = screen.getByRole('dialog', { name: 'Add to Holiday 2026' })
    expect(dialog.tagName).toBe('DIALOG')
    expect(dialog).toHaveAttribute('open')
    expect(dialog).toHaveAttribute('closedby', 'closerequest')
    expect(container).not.toContainElement(dialog)
    expect(document.body).toContainElement(dialog)
  })

  it('is described by its description when given', () => {
    render(<Modal open onClose={vi.fn()} title="Delete this item?" description="This can't be undone." />)
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription("This can't be undone.")
  })

  it('has no description when omitted', () => {
    render(<Modal open onClose={vi.fn()} title="Delete this item?" />)
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby')
  })

  it('renders body content and a footer', () => {
    render(
      <Modal open onClose={vi.fn()} title="Add item" footer={<button>Save item</button>}>
        <p>Body copy</p>
      </Modal>,
    )
    expect(screen.getByText('Body copy')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save item' }).parentElement).toHaveClass('footer')
  })

  it('renders no footer when omitted', () => {
    render(<Modal open onClose={vi.fn()} title="Add item" />)
    expect(document.querySelector('.footer')).toBeNull()
  })

  it.each(['dialog', 'sheet', 'responsive'] as const)('applies the %s variant', (variant) => {
    render(<Modal open onClose={vi.fn()} title="T" variant={variant} />)
    expect(screen.getByRole('dialog')).toHaveClass('panel', `panel--${variant}`)
  })

  it('defaults to the dialog variant and forwards className', () => {
    render(<Modal open onClose={vi.fn()} title="T" className="extra" />)
    expect(screen.getByRole('dialog')).toHaveClass('panel--dialog', 'extra')
  })

  it('closes from the close button', async () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T" />)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('accepts a custom close label', () => {
    render(<Modal open onClose={vi.fn()} title="T" closeLabel="Close dialog" />)
    expect(screen.getByRole('button', { name: 'Close dialog' })).toBeInTheDocument()
  })

  it('asks to close on Escape or the back gesture, and leaves the closing to its owner', () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T" />)
    dismiss()
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByRole('dialog')).toHaveAttribute('open')
  })

  it('reports a close the browser forced, and opens again if its owner keeps it open', () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T"><input aria-label="Title" /></Modal>)
    dismiss(false)
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByRole('dialog')).toHaveAttribute('open')
    expect(screen.getByRole('textbox')).toHaveFocus()
  })

  it('ignores a late close event from a dialog that is open again', () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T" />)
    fireEvent(screen.getByRole('dialog'), new Event('close'))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('ignores cancel and close events from its content, such as a dismissed file picker', () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T"><input type="file" aria-label="Receipt" /></Modal>)
    const file = screen.getByLabelText('Receipt')
    fireEvent(file, new Event('cancel', { bubbles: true, cancelable: true }))
    fireEvent(file, new Event('close', { bubbles: true }))
    expect(onClose).not.toHaveBeenCalled()
  })

  describe('scrim', () => {
    // A press on ::backdrop reaches the dialog itself, at a point outside its box.
    const press = (target: Element, clientX: number, clientY: number) => {
      vi.spyOn(screen.getByRole('dialog'), 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 200))
      fireEvent.mouseDown(target, { clientX, clientY })
    }

    it.each([[50, 150], [350, 150], [150, 50], [150, 350]])('closes on a press at %i, %i, outside the box', (x, y) => {
      const onClose = vi.fn()
      render(<Modal open onClose={onClose} title="T" />)
      press(screen.getByRole('dialog'), x, y)
      expect(onClose).toHaveBeenCalledOnce()
    })

    it('stays open on a press inside the box, or on content that sticks out of it', () => {
      const onClose = vi.fn()
      render(<Modal open onClose={onClose} title="T"><p>Body copy</p></Modal>)
      press(screen.getByRole('dialog'), 150, 150)
      press(screen.getByText('Body copy'), 50, 50)
      expect(onClose).not.toHaveBeenCalled()
    })

    it('stays open when closeOnScrim is false', () => {
      const onClose = vi.fn()
      render(<Modal open onClose={onClose} title="T" closeOnScrim={false} />)
      press(screen.getByRole('dialog'), 50, 50)
      expect(onClose).not.toHaveBeenCalled()
    })
  })

  it('moves focus to the first control in the content', () => {
    render(
      <Modal open onClose={vi.fn()} title="Add item" footer={<button>Save item</button>}>
        <input aria-label="Title" />
      </Modal>,
    )
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveFocus()
  })

  it('falls back to the close button when the content has no controls', () => {
    render(<Modal open onClose={vi.fn()} title="T"><p>Just text</p></Modal>)
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('locks page scroll while open and restores it on close', () => {
    document.body.style.overflow = 'auto'
    const { rerender } = render(<Modal open onClose={vi.fn()} title="T" />)
    expect(document.body.style.overflow).toBe('hidden')
    rerender(<Modal open={false} onClose={vi.fn()} title="T" />)
    expect(document.body.style.overflow).toBe('auto')
  })

  it('returns focus to the element that opened it', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>Add item</button>
          <Modal open={open} onClose={() => setOpen(false)} title="Add item" />
        </>
      )
    }
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Add item' })
    await userEvent.click(opener)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    dismiss()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('keeps content autofocus and still returns focus to the opener', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>Rename</button>
          <Modal open={open} onClose={() => setOpen(false)} title="Rename">
            <button>Cancel</button>
            <input aria-label="Name" autoFocus />
          </Modal>
        </>
      )
    }
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Rename' })
    await userEvent.click(opener)
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
    dismiss()
    expect(opener).toHaveFocus()
  })

  it('returns focus to the opener under StrictMode, which runs effects twice', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <Modal open={open} onClose={() => setOpen(false)} title="T">
            <button>Inside</button>
          </Modal>
        </>
      )
    }
    render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    )
    const opener = screen.getByRole('button', { name: 'Open' })
    await userEvent.click(opener)
    expect(screen.getByRole('button', { name: 'Inside' })).toHaveFocus()
    dismiss()
    expect(opener).toHaveFocus()
  })

  it('renders no dialog on the server, even when open', () => {
    expect(renderToString(<Modal open onClose={vi.fn()} title="Add item" />)).not.toContain('role="dialog"')
  })

  it('carries the theme of the nearest themed ancestor into the portal', () => {
    render(
      <div data-theme="light">
        <Modal open onClose={vi.fn()} title="T" />
      </div>,
    )
    expect(screen.getByRole('dialog').closest('[data-theme]')).toHaveAttribute('data-theme', 'light')
  })

  it('follows a theme change on the themed ancestor while open', async () => {
    render(
      <div data-testid="themed" data-theme="light">
        <Modal open onClose={vi.fn()} title="T" />
      </div>,
    )
    screen.getByTestId('themed').setAttribute('data-theme', 'dark')
    await waitFor(() =>
      expect(screen.getByRole('dialog').closest('[data-theme]')).toHaveAttribute('data-theme', 'dark'),
    )
  })

  it('follows a theme set on <html> while open, and stops watching once closed', async () => {
    const { rerender } = render(<Modal open onClose={vi.fn()} title="T" />)
    document.documentElement.setAttribute('data-theme', 'light')
    // The dialog itself carries the theme; <html> matching closest() would prove nothing.
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('data-theme', 'light'))
    rerender(<Modal open={false} onClose={vi.fn()} title="T" />)
  })

  it('sets no theme on the portal when no ancestor has one', () => {
    render(<Modal open onClose={vi.fn()} title="T" />)
    expect(screen.getByRole('dialog').closest('[data-theme]')).toBeNull()
  })

  it('restores page scroll only when the last modal closes, whichever closes first', () => {
    document.body.style.overflow = 'auto'
    const { rerender } = render(
      <>
        <Modal open onClose={vi.fn()} title="Older" />
        <Modal open onClose={vi.fn()} title="Newer" />
      </>,
    )
    rerender(
      <>
        <Modal open={false} onClose={vi.fn()} title="Older" />
        <Modal open onClose={vi.fn()} title="Newer" />
      </>,
    )
    expect(document.body.style.overflow).toBe('hidden')
    rerender(
      <>
        <Modal open={false} onClose={vi.fn()} title="Older" />
        <Modal open={false} onClose={vi.fn()} title="Newer" />
      </>,
    )
    expect(document.body.style.overflow).toBe('auto')
  })

  it('returns focus to the page when a stacked modal closes after the one that opened it', () => {
    const Stack = ({ older, newer }: { older: boolean; newer: boolean }) => (
      <>
        <button>Opener</button>
        <Modal open={older} onClose={vi.fn()} title="Older">
          <button>Inside older</button>
        </Modal>
        <Modal open={newer} onClose={vi.fn()} title="Newer">
          <button>Inside newer</button>
        </Modal>
      </>
    )
    const { rerender } = render(<Stack older={false} newer={false} />)
    screen.getByRole('button', { name: 'Opener' }).focus()
    rerender(<Stack older newer={false} />)
    expect(screen.getByRole('button', { name: 'Inside older' })).toHaveFocus()
    rerender(<Stack older newer />)
    expect(screen.getByRole('button', { name: 'Inside newer' })).toHaveFocus()

    // The older modal closes first: its control, where the newer one would return focus, is gone.
    rerender(<Stack older={false} newer />)
    expect(screen.getByRole('button', { name: 'Inside newer' })).toHaveFocus()
    rerender(<Stack older={false} newer={false} />)
    expect(screen.getByRole('button', { name: 'Opener' })).toHaveFocus()
  })

  it('returns focus to the page when stacked modals close together', () => {
    const Stack = ({ older, newer }: { older: boolean; newer: boolean }) => (
      <>
        <button>Opener</button>
        <Modal open={older} onClose={vi.fn()} title="Older">
          <button>Inside older</button>
        </Modal>
        <Modal open={newer} onClose={vi.fn()} title="Newer">
          <button>Inside newer</button>
        </Modal>
      </>
    )
    const { rerender } = render(<Stack older={false} newer={false} />)
    screen.getByRole('button', { name: 'Opener' }).focus()
    rerender(<Stack older newer={false} />)
    rerender(<Stack older newer />)
    rerender(<Stack older={false} newer={false} />)
    expect(screen.getByRole('button', { name: 'Opener' })).toHaveFocus()
  })

  it('moves focus into the remaining modal when the top one of two opened together closes', () => {
    const Pair = ({ under, top }: { under: boolean; top: boolean }) => (
      <>
        <button>Page</button>
        <Modal open={under} onClose={vi.fn()} title="Under">
          <button>Under control</button>
        </Modal>
        <Modal open={top} onClose={vi.fn()} title="Top" />
      </>
    )
    const { rerender } = render(<Pair under={false} top={false} />)
    screen.getByRole('button', { name: 'Page' }).focus()
    rerender(<Pair under top />)
    rerender(<Pair under top={false} />)
    expect(screen.getByRole('button', { name: 'Under control' })).toHaveFocus()
    rerender(<Pair under={false} top={false} />)
    expect(screen.getByRole('button', { name: 'Page' })).toHaveFocus()
  })

  it('starts on the first real Tab stop: not a roving option, a disabled control or an unchecked radio', () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <button tabIndex={-1}>Roving</button>
        <button disabled>Disabled</button>
        <input type="radio" name="priority" aria-label="Low" />
        <input type="radio" name="priority" aria-label="High" defaultChecked />
      </Modal>,
    )
    expect(screen.getByRole('radio', { name: 'High' })).toHaveFocus()
  })

  it('starts on an editable region, unless it opts out of Tab', () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <div contentEditable suppressContentEditableWarning tabIndex={-1} aria-label="Skipped" />
        <div contentEditable suppressContentEditableWarning aria-label="Notes" />
        <button>After</button>
      </Modal>,
    )
    expect(screen.getByLabelText('Notes')).toHaveFocus()
  })

  it('starts on the first radio of a group when none is checked', () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <input type="radio" name="priority" aria-label="Low" />
        <input type="radio" name="priority" aria-label="High" />
      </Modal>,
    )
    expect(screen.getByRole('radio', { name: 'Low' })).toHaveFocus()
  })

  it('closes a dialog nested in its content alone', () => {
    const closeOuter = vi.fn()
    const closeInner = vi.fn()
    render(
      <Modal open onClose={closeOuter} title="Edit item">
        <Modal open onClose={closeInner} title="Delete this item?" />
      </Modal>,
    )
    dismiss(true, screen.getByRole<HTMLDialogElement>('dialog', { name: 'Delete this item?' }))
    expect(closeInner).toHaveBeenCalledOnce()
    expect(closeOuter).not.toHaveBeenCalled()
  })

  it('uses the latest onClose without re-running its setup', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = render(<Modal open onClose={first} title="T"><input aria-label="Title" /></Modal>)
    const input = screen.getByRole('textbox')
    rerender(<Modal open onClose={second} title="T"><input aria-label="Title" /></Modal>)
    expect(input).toHaveFocus()
    dismiss()
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  describe('bottom sheet stylesheet', () => {
    const css = readFileSync(resolve(__dirname, 'Modal.module.css'), 'utf8')

    it('turns a responsive modal into a bottom sheet under 720px, matching the layout breakpoint', () => {
      expect(css).toMatch(/@media \(max-width: 719\.98px\)\s*\{\s*\.panel--responsive/)
      expect(css).not.toContain('639px')
    })

    it('keeps the sheet footer clear of the home indicator', () => {
      expect(css).toContain('env(safe-area-inset-bottom')
    })

    it('caps the sheet with dynamic viewport units so browser bars never hide it', () => {
      expect(css).toContain('92dvh')
    })
  })
})
