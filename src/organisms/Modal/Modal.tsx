import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import cx from '../../utils/cx'
import StrokeIcon from '../../utils/StrokeIcon'
import styles from './Modal.module.css'

export type ModalVariant = 'dialog' | 'sheet' | 'responsive'

export interface ModalProps {
  open: boolean
  /** Asks to close: the close button, Escape, Android's back gesture or the scrim. Set `open` to false to do it. */
  onClose: () => void
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  /** Buttons along the bottom, right-aligned. */
  footer?: React.ReactNode
  /** `responsive` is a dialog on wide screens and a bottom sheet under 720px. */
  variant?: ModalVariant
  closeOnScrim?: boolean
  closeLabel?: string
  className?: string
}

/** A radio Tab skips, because its group is entered at the checked one. `:indeterminate` is a radio in a group with none checked. */
const SKIPPED_RADIO = 'input[type="radio"]:not(:checked, :indeterminate)'

/**
 * Focuses the first Tab stop in the content, or the close button when there is none.
 * It tries each element and lets the browser decide: focus does not stick to a hidden or disabled one.
 * The `tabindex` attribute is read, not the property, which is -1 for an editable region that Tab does reach.
 */
function focusFirstControl(dialog: HTMLDialogElement, close: HTMLButtonElement) {
  for (const el of dialog.querySelectorAll<HTMLElement>('*')) {
    if (el === close || el.matches(`[tabindex^="-"], ${SKIPPED_RADIO}`)) continue
    el.focus()
    if (document.activeElement === el) return
  }
  close.focus()
}

/** True when a press landed outside the dialog's box. The browser reports a press on `::backdrop` as one on the dialog. */
function isOutside({ clientX: x, clientY: y }: React.MouseEvent, dialog: HTMLDialogElement) {
  const box = dialog.getBoundingClientRect()
  return x < box.left || x > box.right || y < box.top || y > box.bottom
}

/**
 * Open modals, oldest first. `previous` is where focus goes back to when that modal closes. The browser returns
 * focus for a single dialog, but loses it when stacked dialogs close out of order or together.
 */
const openStack: { dialog: HTMLDialogElement; previous: HTMLElement; start: () => void }[] = []

/** Body overflow from before the first modal opened, restored when the last one closes. */
let savedOverflow = ''

/**
 * A modal dialog on the native `<dialog>`, so the browser keeps focus inside, makes the page behind inert, and closes
 * it on Escape or Android's back gesture. `onClose` is a request: the modal stays open until `open` is false.
 */
export default function Modal({ open, ...props }: ModalProps) {
  // The portal sits on <body>, outside any CobaltProvider, so it re-applies the nearest
  // ancestor's theme, found from a hidden anchor left in place.
  const anchorRef = useRef<HTMLSpanElement>(null)
  const [theme, setTheme] = useState<string>()
  const readTheme = () => anchorRef.current!.closest('[data-theme]')?.getAttribute('data-theme') ?? undefined

  // The portal needs `document`, which doesn't exist during server rendering. Waiting for
  // the first client effect keeps SSR and hydration output identical either way. The theme
  // is read in the same pass, so the first open paints in the right theme.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
    setTheme(readTheme())
  }, [])

  // Re-read on each open in case the theme was switched while the modal was closed, then
  // follow any theme switch while it stays open (a CobaltProvider prop, a toolbar on <html>).
  useEffect(() => {
    if (!open) return
    setTheme(readTheme())
    const observer = new MutationObserver(() => setTheme(readTheme()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'], subtree: true })
    return () => observer.disconnect()
  }, [open])

  return (
    <>
      <span ref={anchorRef} hidden />
      {open && mounted && createPortal(<OpenDialog {...props} theme={theme} />, document.body)}
    </>
  )
}

/** The dialog itself, mounted only while open. */
function OpenDialog({
  onClose,
  title,
  description,
  children,
  footer,
  variant = 'dialog',
  closeOnScrim = true,
  closeLabel = 'Close',
  className = '',
  theme,
}: Omit<ModalProps, 'open'> & { theme?: string }) {
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const returnRef = useRef<HTMLElement | null>(null)
  // The content waits until the dialog is showing: an `autoFocus` control can't take focus in a closed one.
  const [showing, setShowing] = useState(false)
  // Goes up when the browser closes the dialog itself, to show it again if the owner keeps it open.
  const [forcedCloses, setForcedCloses] = useState(0)

  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    // Kept through StrictMode's second effect run and a forced close.
    returnRef.current ??= document.activeElement as HTMLElement
    dialog.showModal()
    setShowing(true)
    return () => dialog.close()
  }, [forcedCloses])

  // Keep a control the content autofocused; otherwise start on the first control. Shown again, always start there.
  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    const focused = document.activeElement
    const autofocused = forcedCloses === 0 && focused !== dialog && dialog.contains(focused)
    if (showing && !autofocused) focusFirstControl(dialog, closeRef.current!)
  }, [showing, forcedCloses])

  useEffect(() => {
    const dialog = dialogRef.current!
    if (openStack.length === 0) savedOverflow = document.body.style.overflow
    const entry = { dialog, previous: returnRef.current!, start: () => focusFirstControl(dialog, closeRef.current!) }
    openStack.push(entry)
    document.body.style.overflow = 'hidden'

    return () => {
      const index = openStack.indexOf(entry)
      openStack.splice(index, 1)
      // A modal opened from inside this one would return focus to a control that is about to go.
      // Hand it this modal's own return target instead, so focus ends back on the page.
      openStack.slice(index).forEach((later) => {
        if (dialog.contains(later.previous)) later.previous = entry.previous
      })
      if (openStack.length === 0) document.body.style.overflow = savedOverflow
      // Only the top modal moves focus: one closing underneath leaves the user where they are.
      if (index < openStack.length) return
      // Two modals opened together share a return target, which the one below makes inert. Focus moves into that one instead.
      const below = openStack[index - 1]
      if (below && (entry.previous === below.dialog || !below.dialog.contains(entry.previous))) below.start()
      else entry.previous.focus()
    }
  }, [])

  // Escape and the back gesture. Events from the content reach here too: a nested Modal's, or a dismissed file picker's.
  const onCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    // One that can't be cancelled is followed by `close`.
    if (e.target !== e.currentTarget || !e.cancelable) return
    e.preventDefault()
    onClose()
  }

  // Closed by the browser, not by the owner. If it is open by now, the event is a late one from an earlier close.
  const onForcedClose = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    if (e.target !== e.currentTarget || e.currentTarget.open) return
    onClose()
    setForcedCloses((count) => count + 1)
  }

  const onPress = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (closeOnScrim && e.target === e.currentTarget && isOutside(e, e.currentTarget)) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      // Escape and back only. `any` would add the scrim, but Safari lacks it, so `onPress` does that everywhere.
      {...{ closedby: 'closerequest' }}
      data-theme={theme}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cx(styles.panel, styles[`panel--${variant}`], className)}
      onCancel={onCancel}
      onClose={onForcedClose}
      onMouseDown={onPress}
    >
      {showing && (
        <>
          <div className={styles.grabber} aria-hidden="true" />
          <div className={styles.header}>
            <div className={styles.heading}>
              <h2 id={titleId} className={styles.title}>
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className={styles.description}>
                  {description}
                </p>
              )}
            </div>
            <button ref={closeRef} type="button" className={styles.close} aria-label={closeLabel} onClick={onClose}>
              <StrokeIcon name="x" size={18} />
            </button>
          </div>
          {children && <div className={styles.body}>{children}</div>}
          {footer && <div className={styles.footer}>{footer}</div>}
        </>
      )}
    </dialog>
  )
}
