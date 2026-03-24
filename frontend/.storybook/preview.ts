import type { Preview } from '@storybook/react-vite';
import '../src/app/styles/tokens.css';
import '../src/app/styles/globals.css';

const preview: Preview = {
  parameters: {
    a11y: {
      test: 'todo',
    },
  },
};

export default preview;
