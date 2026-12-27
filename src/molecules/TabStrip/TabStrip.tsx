import React, { useId, useRef } from 'react'
import styles from './TabStrip.module.css'

/** Where each roving-focus key moves to, as a position in the enabled list. */
function targetPosition(key: string, pos: number, last: number): number | undefined {
  switch (key) {
    case 'ArrowRight': return pos === last ? 0 : pos + 1
    case 'ArrowLeft': return pos <= 0 ? last : pos - 1
    case 'Home': return 0
    case 'End': return last
    default: return undefined
  }
}

export interface TabStripItem {
  value: string
  label: string
  count?: number
  disabled?: boolean
}

export interface TabStripProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  tabs: TabStripItem[]
  value: string
  onChange: (value: string) => void
  /** Prefix for each tab's id: `${idPrefix}-tab-${value}`. Defaults to an id unique to this strip. */
  idPrefix?: string
  /** Id of the panel the tabs control, set as each tab's aria-controls. */
  panelId?: string
}

/**
 * A row of tabs that scrolls sideways when it does not fit. Arrow keys,
 * Home and End move focus and selection between enabled tabs (automatic
 * activation), and only the selected tab is in the Tab order.
 */
export default function TabStrip({
  tabs,
  value,
  onChange,
  idPrefix,
  panelId,
  className = '',
  onKeyDown,
  ...props
}: TabStripProps) {
  const generatedPrefix = useId()
  const prefix = idPrefix ?? generatedPrefix
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const enabled = tabs.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0)
  const selected = tabs.findIndex((t) => t.value === value && !t.disabled)
  const tabStop = selected >= 0 ? selected : enabled[0]

  const select = (index: number) => {
    refs.current[index]?.focus()
    onChange(tabs[index].value)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented) return
    const focused = refs.current.indexOf(document.activeElement as HTMLButtonElement)
    const target = targetPosition(e.key, enabled.indexOf(focused), enabled.length - 1)
    if (target === undefined) return
    e.preventDefault()
    select(enabled[target])
  }

  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      className={[styles.strip, className].filter(Boolean).join(' ')}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {tabs.map((tab, i) => (
        <button
          key={tab.value}
          ref={(el) => { refs.current[i] = el }}
          type="button"
          role="tab"
          id={`${prefix}-tab-${tab.value}`}
          aria-controls={panelId}
          aria-selected={i === selected}
          tabIndex={i === tabStop ? 0 : -1}
          disabled={tab.disabled}
          className={styles.tab}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
          {tab.count !== undefined && <span className={styles.count}>{tab.count}</span>}
        </button>
      ))}
    </div>
  )
}
