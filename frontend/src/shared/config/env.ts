export const env = {
  apiBaseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:8081',
  useLocalData: (import.meta.env.VITE_USE_LOCAL_DATA ?? 'false') === 'true',
};
