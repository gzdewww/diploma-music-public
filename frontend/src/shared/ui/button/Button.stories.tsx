import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/shared/ui/button/Button';

const meta: Meta<typeof Button> = {
  title: 'Shared/Button',
  component: Button,
};

export default meta;

type Story = StoryObj<typeof Button>;

export const Variants: Story = {
  render: () => {
    return (
      <div className='row' style={{ flexWrap: 'wrap' }}>
        <Button variant='primary'>Primary</Button>
        <Button variant='secondary'>Secondary</Button>
        <Button variant='ghost'>Ghost</Button>
        <Button variant='danger'>Danger</Button>
      </div>
    );
  },
};
