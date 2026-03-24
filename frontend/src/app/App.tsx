import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { router } from '@/app/providers/router/router';
import { store } from '@/app/providers/store/store';
import { ThemeProvider } from '@/app/providers/theme/ThemeProvider';

export const App = () => {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </Provider>
  );
};
