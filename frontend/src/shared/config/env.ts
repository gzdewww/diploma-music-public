export const env = {
  apiBaseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:8081',
  useMocks: (import.meta.env.VITE_USE_MOCKS ?? 'true') === 'true',
};
