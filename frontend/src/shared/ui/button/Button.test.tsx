import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import formsCss from '@/app/styles/forms.css?raw';
import { Button } from '@/shared/ui/button/Button';

describe('Button', () => {
  it('renders primary variant class', () => {
    render(<Button variant='primary'>Action</Button>);

    const button = screen.getByRole('button', { name: 'Action' });
    expect(button).toHaveClass('button');
    expect(button).toHaveClass('button--primary');
  });

  it('uses design tokens for primary background', () => {
    expect(formsCss).toMatch(/\.button--primary\s*\{[^}]*background:\s*var\(--primary-accent\)/s);
  });
});
