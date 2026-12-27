import React from 'react'
import cx from '../../utils/cx'
import StrokeIcon, { type StrokeIconName } from '../../utils/StrokeIcon'
import styles from './Banner.module.css'

export type BannerTone = 'info' | 'warning' | 'danger' | 'ok' | 'unknown'

export interface BannerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: BannerTone
  title: React.ReactNode
  /** A control under the text, e.g. “Try again”. */
  action?: React.ReactNode
}

const icons: Record<BannerTone, StrokeIconName> = {
  info: 'info',
  warning: 'alertCircle',
  danger: 'xCircle',
  ok: 'check',
  unknown: 'helpCircle',
}

/** Danger interrupts (`alert`); everything else waits politely (`status`), as Toast does. */
const roleFor = (tone: BannerTone): 'alert' | 'status' => (tone === 'danger' ? 'alert' : 'status')

/**
 * A notice in the page flow. Danger is `role="alert"`, announced at once;
 * every other tone is `role="status"`, announced politely.
 */
export default function Banner({ tone = 'info', title, action, className = '', children, ...props }: BannerProps) {
  return (
    <div
      role={roleFor(tone)}
      className={cx(styles.banner, styles[`banner--${tone}`], className)}
      {...props}
    >
      <StrokeIcon name={icons[tone]} size={18} className={styles.icon} />
      <div className={styles.text}>
        <div className={styles.title}>{title}</div>
        {children && <div className={styles.body}>{children}</div>}
        {action && <div className={styles.actions}>{action}</div>}
      </div>
    </div>
  )
}
