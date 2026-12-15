import * as SecureStore from 'expo-secure-store';

import { API_BASE_URL, AUTH_TOKEN_KEY } from '@/constants/config';
import type { ApiEnvelope, ValidationErrors } from '@/types';

type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  authenticated?: boolean;
  body?: unknown;
};

interface ErrorPayload {
  message?: string;
  errors?: Record<string, string[]>;
}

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readErrorPayload(value: unknown): ErrorPayload {
  if (!isRecord(value)) {
    return {};
  }

  const errors: Record<string, string[]> = {};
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

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const { authenticated = true, body, headers: requestHeaders, ...requestOptions } = options;
  const headers = new Headers(requestHeaders);
  headers.set('Accept', 'application/json');

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (authenticated) {
    const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...requestOptions,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload: unknown = await response.json();

  if (!response.ok) {
    const errorPayload = readErrorPayload(payload);
    throw new ApiError(
      errorPayload.message ?? `The request failed with status ${response.status}.`,
      response.status,
      errorPayload.errors,
    );
  }

  if (!isRecord(payload) || typeof payload.message !== 'string' || !('data' in payload)) {
    throw new Error('The API returned an unexpected response format.');
  }

  return {
    message: payload.message,
    data: payload.data as T,
  };
}
