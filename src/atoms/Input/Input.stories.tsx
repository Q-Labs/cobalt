import type { Meta, StoryObj } from '@storybook/react'
import { expect, userEvent, within } from '@storybook/test'
import Input from './Input'

const meta: Meta<typeof Input> = {
  title: 'Atoms/Input',
  component: Input,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
}
export default meta

type Story = StoryObj<typeof Input>

export const Default: Story = { args: { placeholder: 'Enter your email' } }
export const Email: Story = { args: { type: 'email', placeholder: 'you@cloud129.dev' } }
export const Disabled: Story = { args: { placeholder: 'Unavailable', disabled: true } }

export const Typing: Story = {
  args: { placeholder: 'Start typing...' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('textbox')
    await userEvent.click(input)
    await userEvent.type(input, 'cloud129.dev')
    await expect(input).toHaveValue('cloud129.dev')
  },
}

/** Under 1100px wide the field is 44px tall with 16px text, so iOS Safari does not zoom on focus. */
export const TouchLayout: Story = {
  args: { placeholder: 'Resize under 1100px to see 44px / 16px' },
}
