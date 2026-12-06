import React, { useState } from 'react'
import cx from '../../utils/cx'
import styles from './Stepper.module.css'

export interface StepperProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Names the group, e.g. “Shares for Ana”. */
  label: string
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  decrementLabel?: string
  incrementLabel?: string
  disabled?: boolean
}

/** Two 44px buttons around a number. The number is a polite live region, so each change is read out. */
export default function Stepper({
  label,
  value,
  defaultValue,
  onChange,
  min = 0,
  max = Infinity,
  step = 1,
  decrementLabel = 'One fewer',
  incrementLabel = 'One more',
  disabled = false,
  className = '',
  ...props
}: StepperProps) {
  const [internal, setInternal] = useState(defaultValue ?? min)
  const current = value ?? internal

  const change = (next: number) => {
    if (value === undefined) setInternal(next)
    onChange?.(next)
  }

  return (
    <div role="group" aria-label={label} className={cx(styles.stepper, className)} {...props}>
      <button
        type="button"
        className={styles.button}
        aria-label={decrementLabel}
        disabled={disabled || current - step < min}
        onClick={() => change(current - step)}
      >
        <span aria-hidden="true">−</span>
      </button>
      <output className={styles.value} aria-live="polite">
        {current}
      </output>
      <button
        type="button"
        className={styles.button}
        aria-label={incrementLabel}
        disabled={disabled || current + step > max}
        onClick={() => change(current + step)}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  )
}
