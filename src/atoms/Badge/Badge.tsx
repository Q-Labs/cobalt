import React from 'react'
import StrokeIcon from '../../utils/StrokeIcon'
import styles from './Badge.module.css'

export type BadgeVariant = 'default' | 'active' | 'warning' | 'danger' | 'info' | 'shipped' | 'wip' | 'unknown'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export default function Badge({ variant = 'default', className = '', children, ...props }: BadgeProps) {
  const classes = [styles.badge, styles[`badge--${variant}`], className].filter(Boolean).join(' ')
  return (
    <span className={classes} {...props}>
      {variant === 'unknown' && <StrokeIcon name="helpCircle" size={12} />}
      {children}
    </span>
  )
}
