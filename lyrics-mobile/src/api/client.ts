import * as SecureStore from 'expo-secure-store';

import { API_BASE_URL, AUTH_TOKEN_KEY } from '@/constants/config';
import type { ApiEnvelope, ValidationErrors } from '@/types';

type ApiRequestOptions = Omit<RequestInit, 'body' | 'signal'> & {
  authenticated?: boolean;
  body?: unknown;
};

interface ErrorPayload {
  message?: string;
  errors?: ValidationErrors;
}

type UnauthorizedListener = (sessionError?: string) => void;

const unauthorizedListeners = new Set<UnauthorizedListener>();
const REQUEST_TIMEOUT_MS = 15_000;
const NETWORK_ERROR_MESSAGE =
  'Cannot reach the server. Check that your phone and PC are on the same Wi-Fi and the API URL is correct.';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors?: ValidationErrors,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function subscribeToUnauthorized(listener: UnauthorizedListener) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readErrorPayload(value: unknown): ErrorPayload {
  if (!isRecord(value)) {
    return {};
  }

  const errors: ValidationErrors = {};
  if (isRecord(value.errors)) {
    for (const [field, messages] of Object.entries(value.errors)) {
      if (Array.isArray(messages) && messages.every((message) => typeof message === 'string')) {
        errors[field] = messages;
      }
    }
  }

  return {
    message: typeof value.message === 'string' ? value.message : undefined,
    errors: Object.keys(errors).length > 0 ? errors : undefined,
  };
}

async function clearUnauthorizedSession() {
  let clearFailed = false;
  try {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  } catch {
    clearFailed = true;
  }

  if (clearFailed) {
    const message =
      'Your session expired, but LyriSync could not clear the saved token. Please sign in again after restarting the app.';
    for (const listener of unauthorizedListeners) {
      listener(message);
    }
    throw new ApiError(message, 401);
  }

  for (const listener of unauthorizedListeners) {
    listener();
  }
}

async function fetchJson(url: string, options: RequestInit) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;

  if (__DEV__) {
    console.log(`[LyriSync API] ${options.method ?? 'GET'} ${url}`);
  }

  try {
    response = await fetch(url, { ...options, signal: controller.signal });

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch (error) {
      if (controller.signal.aborted) {
        throw error;
      }

      if (response.ok) {
        throw new ApiError('The LyriSync API returned an invalid JSON response.', response.status);
      }
    }

    return { response, payload };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (controller.signal.aborted) {
      throw new ApiError(
        `The server did not respond within 15 seconds. ${NETWORK_ERROR_MESSAGE}`,
        0,
      );
    }

    throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const { authenticated = true, body, headers: requestHeaders, ...requestOptions } = options;
  const headers = new Headers(requestHeaders);
  headers.set('Accept', 'application/json');
  headers.set('Content-Type', 'application/json');

  if (authenticated) {
    const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const { response, payload } = await fetchJson(`${API_BASE_URL}${path}`, {
    ...requestOptions,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (!response.ok) {
    const errorPayload = readErrorPayload(payload);
    const apiError = new ApiError(
      errorPayload.message ?? `The request failed with status ${response.status}.`,
      response.status,
      errorPayload.errors,
    );

    if (response.status === 401) {
      await clearUnauthorizedSession();
    }

    throw apiError;
  }

  if (!isRecord(payload) || typeof payload.message !== 'string' || !('data' in payload)) {
    throw new ApiError('The LyriSync API returned an unexpected response format.', response.status);
  }

  return {
    message: payload.message,
    data: payload.data as T,
  };
}

export async function testApiConnection(): Promise<string> {
  const { response, payload } = await fetchJson(`${API_BASE_URL}/ping`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    const errorPayload = readErrorPayload(payload);
    throw new ApiError(
      errorPayload.message ?? `The request failed with status ${response.status}.`,
      response.status,
      errorPayload.errors,
    );
  }

  if (!isRecord(payload) || typeof payload.message !== 'string') {
    throw new ApiError('The LyriSync ping endpoint returned an unexpected response.', response.status);
  }

  return payload.message;
}
