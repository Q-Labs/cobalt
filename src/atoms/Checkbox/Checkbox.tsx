import React, { forwardRef, useId } from 'react'
import cx from '../../utils/cx'
import StrokeIcon from '../../utils/StrokeIcon'
import styles from './Checkbox.module.css'

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode
  /** A second line under the label, read out as the checkbox's description. */
  description?: React.ReactNode
}

/**
 * A checkbox row. The whole row is the label, so tapping anywhere on it
 * ticks the box, and the row is at least 44px tall.
 */
const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, className = '', disabled, ...props },
  ref,
) {
  const descriptionId = useId()
  return (
    <label className={cx(styles.row, disabled && styles['row--disabled'], className)}>
      <input
        ref={ref}
        type="checkbox"
        className={styles.input}
        disabled={disabled}
        aria-describedby={description ? descriptionId : undefined}
        {...props}
      />
      <span className={styles.box} aria-hidden="true">
        <StrokeIcon name="check" size={14} />
      </span>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {description && (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
    </label>
  )
})

export default Checkbox
