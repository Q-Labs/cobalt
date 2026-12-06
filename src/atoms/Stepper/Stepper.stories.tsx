import type { Meta, StoryObj } from '@storybook/react'
import { expect, userEvent, within } from '@storybook/test'
import Stepper from './Stepper'

const meta: Meta<typeof Stepper> = {
  title: 'Atoms/Stepper',
  component: Stepper,
  tags: ['autodocs'],
  args: { label: 'Shares for Ana', defaultValue: 1, min: 0 },
}
export default meta

type Story = StoryObj<typeof Stepper>

export const Default: Story = {}
export const AtMinimum: Story = { args: { defaultValue: 0 } }
export const AtMaximum: Story = { args: { defaultValue: 4, max: 4 } }
export const Disabled: Story = { args: { disabled: true } }

export const Counting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'One more' }))
    await expect(canvas.getByRole('status')).toHaveTextContent('2')
  },
}
