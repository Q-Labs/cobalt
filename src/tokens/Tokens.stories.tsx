import type { Meta, StoryObj } from '@storybook/react'

const Swatch = ({ token, on }: { token: string; on?: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
    <span style={{ width: 40, height: 40, borderRadius: 8, background: `var(${token})`, border: '1px solid var(--border-default)', display: 'grid', placeItems: 'center', color: on ? `var(${on})` : undefined }}>
      {on ? 'Aa' : null}
    </span>
    {token}
  </div>
)

const meta: Meta = { title: 'Tokens/Warm', tags: ['autodocs'] }
export default meta

/** Warm means "happening now". It never means a warning. Switch the theme in the toolbar to see both. */
export const Warm: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Swatch token="--warm-default" on="--text-on-warm" />
      <Swatch token="--warm-subtle" on="--warm-text" />
      <p style={{ margin: 0, padding: '8px 12px', borderRadius: 8, background: 'var(--warm-subtle)', color: 'var(--warm-text)', fontFamily: 'var(--font-body)' }}>
        Boarding now at gate 14
      </p>
      <Swatch token="--status-warning" />
    </div>
  ),
}
