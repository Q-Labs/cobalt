import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import Banner from './Banner'

describe('Banner', () => {
  it('renders a title and a line of text', () => {
    render(<Banner title="Bookings didn’t load">Nothing was changed.</Banner>)
    expect(screen.getByText('Bookings didn’t load')).toBeInTheDocument()
    expect(screen.getByText('Nothing was changed.')).toBeInTheDocument()
  })

  it('defaults to the info tone, announced politely', () => {
    render(<Banner title="Heads up" />)
    const banner = screen.getByRole('status')
    expect(banner).toHaveClass('banner', 'banner--info')
  })

  it('announces a danger banner at once', () => {
    render(<Banner tone="danger" title="Not saved" />)
    expect(screen.getByRole('alert')).toHaveClass('banner--danger')
  })

  it.each(['info', 'warning', 'ok', 'unknown'] as const)('announces the %s tone politely', (tone) => {
    render(<Banner tone={tone} title="t" />)
    expect(screen.getByRole('status')).toHaveClass(`banner--${tone}`)
  })

  it.each([
    ['info', 'info'],
    ['warning', 'alertCircle'],
    ['danger', 'xCircle'],
    ['ok', 'check'],
    ['unknown', 'helpCircle'],
  ] as const)('gives the %s tone its own icon', (tone, icon) => {
    const { container } = render(<Banner tone={tone} title="t" />)
    expect(container.querySelector('svg')).toHaveAttribute('data-icon', icon)
  })

  it('renders an optional action under the text', async () => {
    const onRetry = vi.fn()
    render(<Banner tone="danger" title="Not saved" action={<button onClick={onRetry}>Try again</button>} />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
    expect(screen.getByRole('button').parentElement).toHaveClass('actions')
  })

  it('renders no text or action slots when not given', () => {
    const { container } = render(<Banner title="t" />)
    expect(container.querySelector('.body')).toBeNull()
    expect(container.querySelector('.actions')).toBeNull()
  })

  it('forwards className and other props', () => {
    render(<Banner title="t" className="extra" data-testid="b" />)
    expect(screen.getByTestId('b')).toHaveClass('extra')
  })
})
