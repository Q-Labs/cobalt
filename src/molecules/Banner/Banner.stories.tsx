import type { Meta, StoryObj } from '@storybook/react'
import Banner from './Banner'
import Button from '../../atoms/Button'

const meta: Meta<typeof Banner> = {
  title: 'Molecules/Banner',
  component: Banner,
  tags: ['autodocs'],
  decorators: [(Story) => <div style={{ maxWidth: 420 }}><Story /></div>],
}
export default meta

type Story = StoryObj<typeof Banner>

export const Info: Story = { args: { tone: 'info', title: 'Times are local', children: 'Each time is shown in the time zone of the airport.' } }
export const Warning: Story = { args: { tone: 'warning', title: 'Passport expires soon', children: 'Ana’s passport expires 2 months after the trip.' } }
export const Danger: Story = {
  args: { tone: 'danger', title: 'Bookings didn’t load', children: 'Nothing was changed.', action: <Button size="sm" variant="secondary">Try again</Button> },
}
export const Ok: Story = { args: { tone: 'ok', title: 'Meals and refreshments are now owed', children: 'Ask at the desk.' } }
export const Unknown: Story = {
  args: { tone: 'unknown', title: 'One flight isn’t shown', children: 'Lisbon to Porto has no departure time yet.', action: <Button size="sm" variant="secondary">Add the time</Button> },
}
export const TitleOnly: Story = { args: { tone: 'info', title: 'You’re offline' } }
