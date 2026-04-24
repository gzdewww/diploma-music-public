type RuntimeAppConfig = {
  API_URL?: string;
  USE_LOCAL_DATA?: string;
};

declare global {
  interface Window {
    __APP_CONFIG__?: RuntimeAppConfig;
  }
}

const runtimeConfig = window.__APP_CONFIG__;

export const env = {
  apiBaseUrl: runtimeConfig?.API_URL ?? import.meta.env.VITE_API_URL ?? 'http://localhost:8081',
  useLocalData: (runtimeConfig?.USE_LOCAL_DATA ?? import.meta.env.VITE_USE_LOCAL_DATA ?? 'false') === 'true',
};
