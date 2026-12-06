import React from 'react'
import styles from './DashboardLayout.module.css'

export type DashboardSidebarFrom = 'tablet' | 'desktop'

export interface DashboardLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  sidebar: React.ReactNode
  topbar: React.ReactNode
  /** A tab strip (usually `TabStrip`) shown under the top bar at every width. */
  tabs?: React.ReactNode
  /** A bar under the content for a screen's main action. Clears the home indicator. */
  bottomBar?: React.ReactNode
  /**
   * Width at which the sidebar appears. `tablet` (default) shows it from 720px;
   * `desktop` holds it back until 1100px. Below that, only the top bar shows.
   */
  sidebarFrom?: DashboardSidebarFrom
  /** Props for the scrolling content region, e.g. `id` and `role="tabpanel"`. */
  contentProps?: React.HTMLAttributes<HTMLDivElement>
}

export default function DashboardLayout({
  sidebar,
  topbar,
  tabs,
  bottomBar,
  sidebarFrom = 'tablet',
  contentProps = {},
  className = '',
  children,
  ...props
}: DashboardLayoutProps) {
  const { className: contentClassName = '', ...restContentProps } = contentProps
  return (
    <div
      className={[styles.layout, className].filter(Boolean).join(' ')}
      data-sidebar-from={sidebarFrom}
      {...props}
    >
      <div className={styles.sidebarSlot}>{sidebar}</div>
      <div className={styles.main} data-has-bar={bottomBar ? 'true' : 'false'}>
        <div className={styles.header}>
          {topbar}
          {tabs}
        </div>
        <div className={[styles.content, contentClassName].filter(Boolean).join(' ')} {...restContentProps}>
          {children}
        </div>
        {bottomBar && <div className={styles.bottomBar}>{bottomBar}</div>}
      </div>
    </div>
  )
}
