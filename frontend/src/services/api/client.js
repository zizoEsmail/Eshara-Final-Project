import axios from 'axios';
import { ApiError } from '@/types';
import { sessionStore } from './session';
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false';
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  timeout: 15000,
});
apiClient.interceptors.request.use((config) => {
  const s = sessionStore.get();
  if (s?.accessToken) config.headers.Authorization = `Bearer ${s.accessToken}`;
  config.headers['Accept-Language'] = document.documentElement.lang || 'ar';
  return config;
});
apiClient.interceptors.response.use(
  (r) => r,
  (err) => {
    const status = err.response?.status ?? 0;
    if (status === 401 && sessionStore.get()) {
      // token expired / invalid → sign out everywhere in the app
      sessionStore.clear();
      window.dispatchEvent(new Event('hakeem:signed-out'));
    }
    const pd = err.response?.data;
    return Promise.reject(new ApiError(status, pd?.code ?? 'HTTP_ERROR', pd?.title ?? err.message));
  },
);
