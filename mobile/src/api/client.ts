import axios, { AxiosError } from 'axios';
import { ENV } from '@/config/env';
import { ApiError, ApiResponse } from '@/types/auth';
import { storage } from '@/utils/storage';
import { t, localizeSystemText } from '@/localization';

export const apiClient = axios.create({
  baseURL: ENV.API_URL,
  timeout: ENV.TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach Bearer token from secure storage
apiClient.interceptors.request.use(
  async (config) => {
    if (config.headers?.Authorization) return config;

    const token = await storage.getToken();

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response Interceptor: Format error payload
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const responseData = error.response?.data;
    const status = error.response?.status;

    let message = responseData?.message || error.message || t('An unexpected error occurred.');
    let fieldErrors: Record<string, string[]> | undefined;

    if (responseData?.errors) {
      if (typeof responseData.errors === 'object') {
        fieldErrors = Object.entries(responseData.errors).reduce(
          (acc, [key, value]) => {
            acc[key] = (Array.isArray(value) ? value : [value as string]).map(localizeSystemText);

            return acc;
          },
          {} as Record<string, string[]>,
        );
      }
    }

    const customError: ApiError = {
      message: localizeSystemText(message),
      errors: fieldErrors,
      status,
    };

    return Promise.reject(customError);
  },
);
