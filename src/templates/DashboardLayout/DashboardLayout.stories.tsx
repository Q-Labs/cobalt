import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import DashboardLayout from './DashboardLayout'
import Sidebar from '../../organisms/Sidebar'
import Topbar from '../../organisms/Topbar'
import LogoMark from '../../atoms/LogoMark'
import UserBlock from '../../molecules/UserBlock'
import NavItem from '../../molecules/NavItem'
import TabStrip from '../../molecules/TabStrip'
import Button from '../../atoms/Button'

const meta: Meta<typeof DashboardLayout> = {
  title: 'Templates/DashboardLayout',
  component: DashboardLayout,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
}
export default meta

type Story = StoryObj<typeof DashboardLayout>

export const Default: Story = {
  args: {
    sidebar: (
      <Sidebar
        logo={<LogoMark name="ring" size={28} />}
        footer={<UserBlock name="Quincy Iheme" status="Online" />}
      >
        <NavItem label="Dashboard" active />
        <NavItem label="Projects" />
        <NavItem label="Signals" count={4} />
        <NavItem label="Timeline" />
      </Sidebar>
    ),
    topbar: <Topbar title="Command Center" meta="Last updated: 2m ago" />,
    children: <div style={{ color: 'var(--text-secondary)', padding: '32px', textAlign: 'center' }}>Main content area</div>,
  },
}

const tripTabs = [
  { value: 'bookings', label: 'Bookings', count: 6 },
  { value: 'arrivals', label: 'Arrivals' },
  { value: 'itinerary', label: 'Itinerary' },
  { value: 'readiness', label: 'Readiness', count: 2 },
  { value: 'money', label: 'Money' },
  { value: 'documents', label: 'Documents' },
]

function TripTabs() {
  const [value, setValue] = useState('bookings')
  return (
    <TabStrip
      aria-label="Trip sections"
      tabs={tripTabs}
      value={value}
      onChange={setValue}
      idPrefix="trip"
      panelId="trip-panel"
    />
  )
}

/**
 * Narrow the window under 720px: the sidebar hides, the top bar clears the
 * notch, and the tabs become one strip that scrolls sideways.
 */
export const WithTabs: Story = {
  args: {
    ...Default.args,
    topbar: <Topbar title="Lisbon, March" meta="4 travelers" titleAs="h1" />,
    tabs: <TripTabs />,
    contentProps: { id: 'trip-panel', role: 'tabpanel', 'aria-labelledby': 'trip-tab-bookings' },
  },
}

/** A bar for the screen's main action. Under 720px its buttons fill the width and it clears the home indicator. */
export const WithBottomBar: Story = {
  args: {
    ...WithTabs.args,
    bottomBar: <Button>Add booking</Button>,
  },
}

/** The sidebar stays hidden until 1100px, as the Travel OS design draws tablets. */
export const SidebarFromDesktop: Story = {
  args: { ...WithTabs.args, sidebarFrom: 'desktop' },
}
