import React from 'react'
import cx from '../../utils/cx'
import StrokeIcon, { type StrokeIconName } from '../../utils/StrokeIcon'
import styles from './Badge.module.css'

export type BadgeVariant = 'default' | 'active' | 'warning' | 'danger' | 'info' | 'shipped' | 'wip' | 'unknown'

/** Variants that carry an icon, so their meaning never rests on colour alone. */
const icons: Partial<Record<BadgeVariant, StrokeIconName>> = { unknown: 'helpCircle' }

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export default function Badge({ variant = 'default', className = '', children, ...props }: BadgeProps) {
  const icon = icons[variant]
  return (
    <span className={cx(styles.badge, styles[`badge--${variant}`], className)} {...props}>
      {icon && <StrokeIcon name={icon} size={12} />}
      {children}
    </span>
  )
}
