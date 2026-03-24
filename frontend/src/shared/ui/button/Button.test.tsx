import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import globalsCss from '@/app/styles/globals.css?raw';
import { Button } from '@/shared/ui/button/Button';

describe('Button', () => {
  it('renders primary variant class', () => {
    render(<Button variant='primary'>Action</Button>);

    const button = screen.getByRole('button', { name: 'Action' });
    expect(button).toHaveClass('button');
    expect(button).toHaveClass('button--primary');
  });

  it('uses color tokens for primary background in globals.css', () => {
    expect(globalsCss).toMatch(/\.button--primary\s*\{[^}]*background:\s*var\(--color-primary\)/s);
  });
});
