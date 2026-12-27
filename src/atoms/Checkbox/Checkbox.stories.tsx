import type { Meta, StoryObj } from '@storybook/react'
import { expect, userEvent, within } from '@storybook/test'
import Checkbox from './Checkbox'

const meta: Meta<typeof Checkbox> = {
  title: 'Atoms/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  args: { label: 'Ana Ribeiro' },
  decorators: [(Story) => <div style={{ maxWidth: 360 }}><Story /></div>],
}
export default meta

type Story = StoryObj<typeof Checkbox>

export const Default: Story = {}
export const Checked: Story = { args: { defaultChecked: true } }
export const WithDescription: Story = { args: { description: 'Splits this expense', defaultChecked: true } }
export const Disabled: Story = { args: { disabled: true, description: 'Left the trip' } }

/** Tapping anywhere on the row ticks the box. */
export const RowIsTheTarget: Story = {
  args: { description: 'Tap the words, not just the box' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByText('Tap the words, not just the box'))
    await expect(canvas.getByRole('checkbox')).toBeChecked()
  },
}
