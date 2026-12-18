import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Reveal } from './Reveal';

describe('Reveal', () => {
  it('shows its content straight away when the browser cannot watch scrolling', () => {
    // jsdom (the test browser) has no IntersectionObserver, like some very old browsers.
    render(
      <Reveal variant="left" delay={120}>
        <p>Hello</p>
      </Reveal>,
    );
    const wrapper = screen.getByText('Hello').parentElement!;
    expect(wrapper).toHaveAttribute('data-shown');
    expect(wrapper).toHaveClass('reveal', 'reveal-left');
    expect(wrapper.style.getPropertyValue('--reveal-delay')).toBe('120ms');
  });
});
