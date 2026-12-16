const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const fallbackApiUrl = 'http://localhost:8000/api';

export const API_BASE_URL = (configuredApiUrl || fallbackApiUrl).replace(/\/+$/, '');

export const AUTH_TOKEN_KEY = 'lyrisync_auth_token';
