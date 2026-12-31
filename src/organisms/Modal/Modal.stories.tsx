import type { Meta, StoryObj } from '@storybook/react'
import { useState } from 'react'
import { expect, userEvent, within } from '@storybook/test'
import Modal, { type ModalProps } from './Modal'
import Button from '../../atoms/Button'
import Input from '../../atoms/Input'
import Checkbox from '../../atoms/Checkbox'
import Stepper from '../../atoms/Stepper'
import Banner from '../../molecules/Banner'

const meta: Meta<typeof Modal> = {
  title: 'Organisms/Modal',
  component: Modal,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
}
export default meta

type Story = StoryObj<typeof Modal>

function Demo(props: Partial<ModalProps>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Modal
        title="Add to Holiday 2026"
        description="Check the details before saving."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => setOpen(false)}>Save item</Button>
          </>
        }
        {...props}
        open={open}
        onClose={() => setOpen(false)}
      >
        {props.children ?? <Input aria-label="Title" defaultValue="Ray-Ban Meta Wayfarer (Gen 2)" />}
      </Modal>
    </>
  )
}

export const Dialog: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }))
    const body = within(canvasElement.ownerDocument.body)
    await expect(body.getByRole('dialog', { name: 'Add to Holiday 2026' })).toBeInTheDocument()
    // A scripted Escape can't close a native dialog: only a real key press does.
    await userEvent.click(body.getByRole('button', { name: 'Close' }))
    await expect(body.queryByRole('dialog')).toBeNull()
  },
}

export const Sheet: Story = { render: () => <Demo variant="sheet" title="Reserve this gift?" description="Other guests will see it's taken." /> }

export const Responsive: Story = { render: () => <Demo variant="responsive" /> }

export const Destructive: Story = {
  render: () => (
    <Demo
      title="Delete this item?"
      description="Guests who reserved it won't be told. This can't be undone."
      footer={<Button variant="ghost">Cancel</Button>}
    />
  ),
}

/**
 * The split editor from Travel OS: a responsive modal that is a bottom sheet under 720px,
 * with checkbox rows, steppers and an inline error banner. Narrow the window to see the sheet.
 */
export const SplitEditorSheet: Story = {
  render: () => (
    <Demo
      variant="responsive"
      title="Split this expense"
      description="Who shares the 84.00 EUR dinner?"
      footer={<Button>Save split</Button>}
    >
      <Banner tone="danger" title="Not saved. There’s no connection." />
      {['Ana', 'Ben', 'Chloé'].map((name) => (
        <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Checkbox label={name} defaultChecked />
          <Stepper label={`Shares for ${name}`} defaultValue={1} min={1} />
        </div>
      ))}
    </Demo>
  ),
}
