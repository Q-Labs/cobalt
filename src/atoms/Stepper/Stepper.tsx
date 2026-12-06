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

/** Decimal places in a number, including exponent form (`1e-7` has 7), so step arithmetic can be rounded back to them. */
const decimals = (n: number) => {
  const [mantissa, exponent = '0'] = String(n).split('e-')
  return (mantissa.split('.')[1] ?? '').length + Number(exponent)
}

interface StepButtonProps {
  label: string
  glyph: string
  disabled: boolean
  onClick: () => void
}

function StepButton({ label, glyph, disabled, onClick }: StepButtonProps) {
  return (
    <button type="button" className={styles.button} aria-label={label} disabled={disabled} onClick={onClick}>
      <span aria-hidden="true">{glyph}</span>
    </button>
  )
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

  const places = Math.max(decimals(step), decimals(current))
  const round = (n: number) => Number(n.toFixed(places))
  const down = round(current - step)
  const up = round(current + step)

  const change = (next: number) => {
    if (value === undefined) setInternal(next)
    onChange?.(next)
  }

  return (
    <div role="group" aria-label={label} className={cx(styles.stepper, className)} {...props}>
      <StepButton label={decrementLabel} glyph="−" disabled={disabled || down < min} onClick={() => change(down)} />
      <output className={styles.value} aria-live="polite">
        {current}
      </output>
      <StepButton label={incrementLabel} glyph="+" disabled={disabled || up > max} onClick={() => change(up)} />
    </div>
  )
}
