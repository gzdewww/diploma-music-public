import type { Meta, StoryObj } from '@storybook/react-vite';

const paletteTokens = [
  '--color-primary',
  '--color-primary-variant',
  '--color-accent',
  '--color-bg',
  '--color-surface',
  '--color-text-primary',
  '--color-text-secondary',
  '--color-border',
  '--color-success',
  '--color-warning',
  '--color-error',
] as const;

const meta: Meta = {
  title: 'Styles/Palette',
};

export default meta;

type Story = StoryObj;

export const NebulaViolet: Story = {
  render: () => {
    return (
      <div className='grid'>
        {paletteTokens.map((tokenName) => (
          <div key={tokenName} className='panel row row--between'>
            <div>
              <strong>{tokenName}</strong>
            </div>
            <div
              aria-label={tokenName}
              style={{
                width: '72px',
                height: '36px',
                borderRadius: '10px',
                border: '1px solid var(--color-border)',
                background: `var(${tokenName})`,
              }}
            />
          </div>
        ))}
      </div>
    );
  },
};
