import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { expect, userEvent, within } from '@storybook/test'
import TabStrip, { type TabStripProps } from './TabStrip'

const tripTabs = [
  { value: 'bookings', label: 'Bookings', count: 6 },
  { value: 'arrivals', label: 'Arrivals' },
  { value: 'itinerary', label: 'Itinerary' },
  { value: 'readiness', label: 'Readiness', count: 2 },
  { value: 'money', label: 'Money' },
  { value: 'documents', label: 'Documents' },
  { value: 'rights', label: 'Rights' },
]

function Controlled(args: Omit<TabStripProps, 'value' | 'onChange'> & { value?: string }) {
  const [value, setValue] = useState(args.value ?? args.tabs[0].value)
  return <TabStrip {...args} value={value} onChange={setValue} />
}

const meta: Meta<typeof TabStrip> = {
  title: 'Molecules/TabStrip',
  component: TabStrip,
  tags: ['autodocs'],
  render: (args) => <Controlled {...args} />,
  args: { 'aria-label': 'Trip sections', tabs: tripTabs },
}
export default meta

type Story = StoryObj<typeof TabStrip>

export const Default: Story = {}

export const WithDisabledTab: Story = {
  args: { tabs: tripTabs.map((t) => (t.value === 'rights' ? { ...t, disabled: true } : t)) },
}

/** At phone width the strip scrolls sideways instead of wrapping. */
export const Phone: Story = {
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  decorators: [(Story) => <div style={{ maxWidth: 402 }}><Story /></div>],
}

export const KeyboardNavigation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const first = canvas.getByRole('tab', { name: /Bookings/ })
    first.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('tab', { name: 'Arrivals' })).toHaveAttribute('aria-selected', 'true')
  },
}
