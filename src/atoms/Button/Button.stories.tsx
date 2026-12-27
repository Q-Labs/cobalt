import type { Meta, StoryObj } from '@storybook/react'
import { expect, userEvent, within } from '@storybook/test'
import Button from './Button'

const meta: Meta<typeof Button> = {
  title: 'Atoms/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
}
export default meta

type Story = StoryObj<typeof Button>

export const Primary: Story = { args: { children: 'Launch Mission', variant: 'primary' } }
export const Ghost: Story = { args: { children: 'View Details', variant: 'ghost' } }
export const Small: Story = { args: { children: 'Action', size: 'sm' } }
export const Large: Story = { args: { children: 'Get Started', size: 'lg' } }
export const Disabled: Story = { args: { children: 'Unavailable', disabled: true } }

export const Clickable: Story = {
  args: { children: 'Click me' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: 'Click me' })
    await userEvent.click(button)
    await expect(button).toBeInTheDocument()
  },
}

/**
 * Every size side by side. Under 1100px wide (touch layouts) the default size is 44px tall,
 * and the small size keeps its look but gets a 44px tap area. From 1100px the sizes are as in 0.4.0.
 */
export const AllSizes: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Button size="sm">Small</Button>
      <Button>Default</Button>
      <Button size="lg">Large</Button>
    </div>
  ),
}
