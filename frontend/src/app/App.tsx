import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { router } from '@/app/providers/router/router';
import { store } from '@/app/providers/store/store';
import { ThemeProvider } from '@/app/providers/theme/ThemeProvider';
import { SessionBootstrap } from '@/app/providers/store/SessionBootstrap';
import { MockModeBanner } from '@/shared/ui/mock-mode/MockModeBanner';

export const App = () => {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <MockModeBanner />
        <SessionBootstrap />
        <RouterProvider router={router} />
      </ThemeProvider>
    </Provider>
  );
};
