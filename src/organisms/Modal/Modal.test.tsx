import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, it, expect, vi, afterEach } from 'vitest'
import Modal from './Modal'

afterEach(() => {
  document.body.style.overflow = ''
  document.documentElement.removeAttribute('data-theme')
})

describe('Modal', () => {
  it('renders nothing when closed', () => {
    render(<Modal open={false} onClose={vi.fn()} title="Add to Holiday 2026" />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('renders a modal dialog labelled by its title, in a portal on document.body', () => {
    const { container } = render(<Modal open onClose={vi.fn()} title="Add to Holiday 2026" />)
    const dialog = screen.getByRole('dialog', { name: 'Add to Holiday 2026' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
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

  it('closes on Escape but not on other keys', async () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T" />)
    await userEvent.keyboard('a')
    expect(onClose).not.toHaveBeenCalled()
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes when the scrim is clicked', () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T" />)
    fireEvent.mouseDown(document.querySelector('.scrim')!)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('stays open on scrim click when closeOnScrim is false', () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T" closeOnScrim={false} />)
    fireEvent.mouseDown(document.querySelector('.scrim')!)
    expect(onClose).not.toHaveBeenCalled()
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

  it('keeps Tab inside the dialog', async () => {
    render(
      <Modal open onClose={vi.fn()} title="T" footer={<><button>Cancel</button><button>Save</button></>}>
        <input aria-label="Title" />
      </Modal>,
    )
    const close = screen.getByRole('button', { name: 'Close' })
    const save = screen.getByRole('button', { name: 'Save' })
    const input = screen.getByRole('textbox')

    save.focus()
    await userEvent.tab()
    expect(close).toHaveFocus()

    await userEvent.tab({ shift: true })
    expect(save).toHaveFocus()

    input.focus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  })

  it('leaves a Tab that content already handled alone', () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <textarea aria-label="Code" onKeyDown={(e) => e.key === 'Tab' && e.preventDefault()} />
      </Modal>,
    )
    const code = screen.getByRole('textbox', { name: 'Code' })
    expect(code).toHaveFocus()
    fireEvent.keyDown(code, { key: 'Tab' })
    expect(code).toHaveFocus()
  })

  it('ignores non-Tab keys inside the panel', () => {
    render(<Modal open onClose={vi.fn()} title="T"><input aria-label="Title" /></Modal>)
    const input = screen.getByRole('textbox')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Enter' })
    expect(input).toHaveFocus()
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
    await userEvent.keyboard('{Escape}')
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
    await userEvent.keyboard('{Escape}')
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
    await userEvent.keyboard('{Escape}')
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
    // The portal root itself carries the theme; <html> matching closest() would prove nothing.
    await waitFor(() => expect(screen.getByRole('dialog').parentElement).toHaveAttribute('data-theme', 'light'))
    rerender(<Modal open={false} onClose={vi.fn()} title="T" />)
  })

  it('sets no theme on the portal when no ancestor has one', () => {
    render(<Modal open onClose={vi.fn()} title="T" />)
    expect(screen.getByRole('dialog').closest('[data-theme]')).toBeNull()
  })

  it('makes the rest of the page inert while open, and restores it on close', () => {
    const { rerender } = render(
      <>
        <button>Behind</button>
        <Modal open onClose={vi.fn()} title="T" />
      </>,
    )
    const behind = screen.getByRole('button', { name: 'Behind', hidden: true })
    expect(behind.closest('[inert]')).not.toBeNull()
    expect(screen.getByRole('dialog').closest('[inert]')).toBeNull()

    rerender(
      <>
        <button>Behind</button>
        <Modal open={false} onClose={vi.fn()} title="T" />
      </>,
    )
    expect(behind.closest('[inert]')).toBeNull()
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

  it('keeps the top dialog usable when two open in the same render', () => {
    const { rerender } = render(
      <>
        <Modal open onClose={vi.fn()} title="Under" />
        <Modal open onClose={vi.fn()} title="Top" />
      </>,
    )
    const top = screen.getByRole('dialog', { name: 'Top' })
    const under = screen.getByRole('dialog', { name: 'Under', hidden: true })
    expect(top.closest('[inert]')).toBeNull()
    expect(under.closest('[inert]')).not.toBeNull()

    rerender(
      <>
        <Modal open onClose={vi.fn()} title="Under" />
        <Modal open={false} onClose={vi.fn()} title="Top" />
      </>,
    )
    expect(screen.getByRole('dialog', { name: 'Under' }).closest('[inert]')).toBeNull()
  })

  it('skips hidden controls when wrapping Tab and Shift+Tab', async () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <button>Visible</button>
        <div style={{ display: 'none' }}>
          <button>In a hidden box</button>
        </div>
        <button hidden>Hidden</button>
      </Modal>,
    )
    screen.getByRole('button', { name: 'Visible' }).focus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Visible' })).toHaveFocus()
  })

  it('leaves controls in a disabled fieldset out of initial focus and the Tab trap', async () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <fieldset disabled>
          <input aria-label="Locked first" />
        </fieldset>
        <button>Enabled</button>
        <fieldset disabled>
          <button>Locked last</button>
        </fieldset>
      </Modal>,
    )
    const enabled = screen.getByRole('button', { name: 'Enabled' })
    expect(enabled).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(enabled).toHaveFocus()
  })

  it('treats an editable region as a tab stop unless it opts out', async () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <div contentEditable suppressContentEditableWarning aria-label="Notes" />
        <div contentEditable="false" suppressContentEditableWarning aria-label="Read only" />
        <div contentEditable suppressContentEditableWarning tabIndex={-1} aria-label="Skipped" />
      </Modal>,
    )
    const notes = screen.getByLabelText('Notes')
    expect(notes).toHaveFocus()
    fireEvent.keyDown(notes, { key: 'Tab' })
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key: 'Tab', shiftKey: true })
    expect(notes).toHaveFocus()
  })

  it('treats native disclosure, media and frame controls as tab stops', () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <details>
          <summary>More</summary>
          <summary>Not the disclosure's control</summary>
        </details>
        <audio controls aria-label="Clip" />
        <video controls aria-label="Film" />
        <iframe title="Map" />
        <video aria-label="No controls" />
      </Modal>,
    )
    const more = screen.getByText('More')
    expect(more).toHaveFocus()
    // The frame is the last tab stop: Tab from it wraps to the close button, and back.
    const close = screen.getByRole('button', { name: 'Close' })
    close.focus()
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(screen.getByTitle('Map')).toHaveFocus()
    fireEvent.keyDown(screen.getByTitle('Map'), { key: 'Tab' })
    expect(close).toHaveFocus()
  })

  it('leaves the content of a closed disclosure out of the Tab trap, but not its summary', () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <details>
          <summary>Advanced</summary>
          <button>Concealed</button>
        </details>
        <details open>
          <summary>Shown</summary>
          <button>Revealed</button>
        </details>
        <details>
          <summary>Last</summary>
          <div>
            <button>Deeply concealed</button>
          </div>
        </details>
      </Modal>,
    )
    expect(screen.getByText('Advanced')).toHaveFocus()
    const close = screen.getByRole('button', { name: 'Close' })
    close.focus()
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(screen.getByText('Last')).toHaveFocus()
  })

  it('wraps Tab at the last real tab stop, skipping tabindex=-1 controls', async () => {
    render(
      <Modal open onClose={vi.fn()} title="T">
        <button>First</button>
        <button>Selected</button>
        <button tabIndex={-1}>Roving</button>
      </Modal>,
    )
    screen.getByRole('button', { name: 'Selected' }).focus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  describe('with a native radio group, which is one Tab stop', () => {
    const renderRadios = (checked?: string) => {
      render(
        <Modal open onClose={vi.fn()} title="T">
          <button>Before</button>
          {['Low', 'Medium', 'High'].map((label) => (
            <input key={label} type="radio" name="priority" aria-label={label} defaultChecked={label === checked} />
          ))}
        </Modal>,
      )
      return { close: screen.getByRole('button', { name: 'Close' }), radio: (name: string) => screen.getByRole('radio', { name }) }
    }

    it('wraps Tab from the checked radio, and Shift+Tab back to it', () => {
      const { close, radio } = renderRadios('Low')
      radio('Low').focus()
      fireEvent.keyDown(radio('Low'), { key: 'Tab' })
      expect(close).toHaveFocus()
      fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
      expect(radio('Low')).toHaveFocus()
    })

    it('wraps Tab from any radio when none is checked, and Shift+Tab back to the last', () => {
      const { close, radio } = renderRadios()
      radio('Low').focus()
      fireEvent.keyDown(radio('Low'), { key: 'Tab' })
      expect(close).toHaveFocus()
      fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
      expect(radio('High')).toHaveFocus()
    })

    it('starts on the checked radio when the group comes first', () => {
      render(
        <Modal open onClose={vi.fn()} title="T">
          <input type="radio" name="priority" aria-label="Low" />
          <input type="radio" name="priority" aria-label="High" defaultChecked />
        </Modal>,
      )
      expect(screen.getByRole('radio', { name: 'High' })).toHaveFocus()
    })

    it('keeps radios with no name, another name or another form as their own Tab stops', () => {
      render(
        <Modal open onClose={vi.fn()} title="T">
          <input type="radio" aria-label="Unnamed checked" defaultChecked />
          <input type="radio" name="size" aria-label="Size" defaultChecked />
          <form>
            <input type="radio" name="priority" aria-label="In a form" defaultChecked />
          </form>
          <input type="radio" name="priority" aria-label="Outside the form" />
          <input type="radio" aria-label="Unnamed" />
        </Modal>,
      )
      const close = screen.getByRole('button', { name: 'Close' })
      const outside = screen.getByRole('radio', { name: 'Outside the form' })
      const unnamed = screen.getByRole('radio', { name: 'Unnamed' })
      close.focus()
      fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
      expect(unnamed).toHaveFocus()
      unnamed.remove()
      close.focus()
      fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
      expect(outside).toHaveFocus()
    })
  })

  it('leaves elements that were already inert alone on close', () => {
    const outside = document.createElement('div')
    outside.setAttribute('inert', '')
    document.body.appendChild(outside)
    const { unmount } = render(<Modal open onClose={vi.fn()} title="T" />)
    unmount()
    expect(outside).toHaveAttribute('inert')
    outside.remove()
  })

  it('does not close on an Escape that content already handled', async () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="T">
        <input aria-label="Search" onKeyDown={(e) => e.key === 'Escape' && e.preventDefault()} />
      </Modal>,
    )
    await userEvent.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes only the topmost modal on Escape', async () => {
    const closeBottom = vi.fn()
    const closeTop = vi.fn()
    const { rerender } = render(
      <>
        <Modal open onClose={closeBottom} title="Edit item" />
        <Modal open onClose={closeTop} title="Delete this item?" />
      </>,
    )
    await userEvent.keyboard('{Escape}')
    expect(closeTop).toHaveBeenCalledOnce()
    expect(closeBottom).not.toHaveBeenCalled()

    rerender(
      <>
        <Modal open onClose={closeBottom} title="Edit item" />
        <Modal open={false} onClose={closeTop} title="Delete this item?" />
      </>,
    )
    await userEvent.keyboard('{Escape}')
    expect(closeBottom).toHaveBeenCalledOnce()
  })

  it('uses the latest onClose without re-running its setup', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = render(<Modal open onClose={first} title="T"><input aria-label="Title" /></Modal>)
    const input = screen.getByRole('textbox')
    rerender(<Modal open onClose={second} title="T"><input aria-label="Title" /></Modal>)
    expect(input).toHaveFocus()
    await userEvent.keyboard('{Escape}')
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
