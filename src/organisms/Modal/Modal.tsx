import React, { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import cx from '../../utils/cx'
import StrokeIcon from '../../utils/StrokeIcon'
import styles from './Modal.module.css'

export type ModalVariant = 'dialog' | 'sheet' | 'responsive'

export interface ModalProps {
  open: boolean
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

/**
 * Elements browsers make Tab stops on their own that some DOMs (jsdom) report with a
 * `tabIndex` of -1: an editable region, a disclosure's summary, media with controls, a frame.
 */
const NATIVE_TAB_STOPS =
  '[contenteditable]:not([contenteditable="false"]), details > summary:first-of-type, audio[controls], video[controls], iframe'
const FOCUSABLE = `a[href], area[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), ${NATIVE_TAB_STOPS}`

/** True for a Tab stop. A native one is recognised by its markup unless a `tabindex` overrides it. */
const isTabStop = (node: HTMLElement) =>
  node.tabIndex >= 0 || (!node.hasAttribute('tabindex') && node.matches(NATIVE_TAB_STOPS))

/**
 * True when the node or an ancestor inside `container` is `hidden`, not displayed, or inside a
 * closed `<details>` other than through its first summary, which stays visible.
 */
const isHidden = (node: HTMLElement, container: HTMLElement) => {
  for (let el: HTMLElement | null = node, child: HTMLElement | null = null; el && el !== container; child = el, el = el.parentElement) {
    if (el.hidden || getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden') return true
    if (el instanceof HTMLDetailsElement && !el.open && child !== el.querySelector(':scope > summary')) return true
  }
  return false
}

const isRadio = (node: HTMLElement): node is HTMLInputElement => node instanceof HTMLInputElement && node.type === 'radio'

/**
 * Controls in Tab order: a roving `tabIndex={-1}` option is focusable but not a Tab stop,
 * and a hidden or disabled control can't take focus at all. `:disabled` also catches a
 * control inside a disabled fieldset, which the `[disabled]` attribute check misses.
 * A native radio group is one Tab stop: the focused radio, else the checked one. With
 * neither, every radio stays, because Tab enters at the first and Shift+Tab at the last.
 */
const focusablesIn = (el: HTMLElement) =>
  Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE))
    .filter((node) => isTabStop(node) && !node.matches(':disabled') && !isHidden(node, el))
    .filter((node, _, nodes) => {
      if (!isRadio(node) || !node.name) return true
      const group = nodes.filter(isRadio).filter((radio) => radio.name === node.name && radio.form === node.form)
      const stop = group.find((radio) => radio === document.activeElement) ?? group.find((radio) => radio.checked)
      return !stop || stop === node
    })

/**
 * Open modals, oldest first. Only the last one answers Escape, so a nested dialog closes alone.
 * `previous` is where focus goes back to when that modal closes.
 */
const openStack: { id: symbol; root: HTMLElement; previous: HTMLElement; start: () => HTMLElement }[] = []

/** Body overflow from before the first modal opened, restored when the last one closes. */
let savedOverflow = ''

/** Elements this module made inert, so elements that were already inert are left alone. */
const madeInert = new Set<Element>()

/**
 * Makes everything on <body> inert except the top modal's root. Run on every open and close,
 * so two modals opened in the same render end with only the top one usable.
 */
function syncInert() {
  const top = openStack[openStack.length - 1]?.root
  Array.from(document.body.children).forEach((el) => {
    if (el === top) {
      if (madeInert.delete(el)) el.removeAttribute('inert')
    } else if (top && !el.hasAttribute('inert')) {
      el.setAttribute('inert', '')
      madeInert.add(el)
    }
  })
  if (!top) {
    madeInert.forEach((el) => el.removeAttribute('inert'))
    madeInert.clear()
  }
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = 'dialog',
  closeOnScrim = true,
  closeLabel = 'Close',
  className = '',
}: ModalProps) {
  const titleId = useId()
  const descriptionId = useId()
  const anchorRef = useRef<HTMLSpanElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // The portal sits on <body>, outside any CobaltProvider, so it re-applies the nearest
  // ancestor's theme, found from a hidden anchor left in place.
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

  // Where focus goes back to on close. It is read while rendering the open modal (only after mount, so on the client), before its
  // content mounts, because an `autoFocus` control inside moves focus during that commit.
  const returnTargetRef = useRef<HTMLElement | null>(null)
  // Cleared while closed, and kept through StrictMode's second effect run while open.
  if (!open) returnTargetRef.current = null
  else if (mounted && !returnTargetRef.current) returnTargetRef.current = document.activeElement as HTMLElement

  // Re-read on each open in case the theme was switched while the modal was closed, then
  // follow any theme switch while it stays open (a CobaltProvider prop, a toolbar on <html>).
  useEffect(() => {
    if (!open) return
    setTheme(readTheme())
    const observer = new MutationObserver(() => setTheme(readTheme()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'], subtree: true })
    return () => observer.disconnect()
  }, [open])

  useEffect(() => {
    if (!open || !mounted) return
    const id = Symbol('modal')
    if (openStack.length === 0) savedOverflow = document.body.style.overflow
    const panel = panelRef.current!
    const close = closeRef.current!
    // The first control in the content; the close button is the fallback.
    const start = () => focusablesIn(panel).find((el) => el !== close) ?? close
    const entry = { id, root: rootRef.current!, previous: returnTargetRef.current!, start }
    openStack.push(entry)
    document.body.style.overflow = 'hidden'

    // Take the rest of the page out of reach (Tab, clicks, screen-reader browsing) while open.
    syncInert()

    // Keep a control the content autofocused; otherwise start on the first control.
    if (!panel.contains(document.activeElement)) start().focus()

    const onKey = (e: KeyboardEvent) => {
      // Skip an Escape that content inside already handled (a combobox closing its own list).
      if (e.key === 'Escape' && !e.defaultPrevented && openStack[openStack.length - 1].id === id) onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)

    return () => {
      const index = openStack.indexOf(entry)
      openStack.splice(index, 1)
      // A modal opened from inside this one would return focus to a control that is about to go.
      // Hand it this modal's own return target instead, so focus ends back on the page.
      openStack.slice(index).forEach((later) => {
        if (entry.root.contains(later.previous)) later.previous = entry.previous
      })
      document.removeEventListener('keydown', onKey)
      if (openStack.length === 0) document.body.style.overflow = savedOverflow
      syncInert()
      // Only the top modal moves focus: one closing underneath leaves the user where they are.
      // Focus after removing inert, because an inert element can't take focus.
      // A return target outside the modal now on top is inert (two modals opened together
      // share one), so focus moves into that modal instead.
      if (index === openStack.length) {
        const below = openStack[index - 1]
        ;(below && !below.root.contains(entry.previous) ? below.start() : entry.previous).focus()
      }
    }
  }, [open, mounted])

  const trapTab = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Skip a Tab that content already handled (an editor inserting indentation).
    if (e.key !== 'Tab' || e.defaultPrevented) return
    const focusables = focusablesIn(panelRef.current!)
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  // An empty, hidden anchor stays in place so the modal can find its themed ancestor.
  const anchor = <span ref={anchorRef} hidden />
  if (!open || !mounted) return anchor

  return (
    <>
      {anchor}
      {createPortal(
        <div ref={rootRef} className={styles.root} data-theme={theme}>
          <div className={styles.scrim} aria-hidden="true" onMouseDown={closeOnScrim ? onClose : undefined} />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            className={cx(styles.panel, styles[`panel--${variant}`], className)}
            onKeyDown={trapTab}
          >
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
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
