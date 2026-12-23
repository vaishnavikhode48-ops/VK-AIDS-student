import { ApiResponse, CreateItemPayload, ItemStatus } from '../types';

export const API_URL = (import.meta.env.VITE_API_URL || '').trim();
export const IS_API_CONFIGURED = API_URL.length > 0;

async function postApi(
  payload: Record<string, unknown>,
  signal?: AbortSignal
): Promise<ApiResponse> {
  if (!IS_API_CONFIGURED) {
    return {
      ok: false,
      error: 'VITE_API_URL is not configured. Add your Apps Script Web App URL to continue.',
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      error: 'You appear to be offline. Check your connection and try again.',
    };
  }

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify(payload),
      signal,
    });

    const rawText = await response.text();
    let parsed: ApiResponse;
    try {
      parsed = JSON.parse(rawText) as ApiResponse;
    } catch {
      return {
        ok: false,
        error: response.ok
          ? 'Received an unexpected response from the server.'
          : `Request failed (${response.status}). Please verify your API URL deployment.`,
      };
    }

    if (!response.ok && parsed.ok !== false) {
      return { ok: false, error: `Request failed (${response.status}).` };
    }

    return parsed;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        ok: false,
        error: 'You are offline. Reconnect and try again.',
      };
    }
    return {
      ok: false,
      error: 'Unable to reach the server. Please check your connection and try again.',
    };
  }
}

export const api = {
  login: (studentId: string, signal?: AbortSignal) =>
    postApi({ action: 'login', studentId }, signal),

  list: (studentId: string, signal?: AbortSignal) =>
    postApi({ action: 'list', studentId }, signal),

  create: (studentId: string, data: CreateItemPayload) =>
    postApi({ action: 'create', studentId, ...data }),

  like: (studentId: string, id: string) =>
    postApi({ action: 'like', studentId, id }),

  comment: (studentId: string, id: string, name: string, text: string) =>
    postApi({ action: 'comment', studentId, id, name, text }),

  report: (studentId: string, id: string) =>
    postApi({ action: 'report', studentId, id }),

  resolve: (studentId: string, id: string, pin: string) =>
    postApi({ action: 'resolve', studentId, id, pin }),

  notify: (studentId: string, id: string, name: string, email: string, text: string) =>
    postApi({ action: 'notify', studentId, id, name, email, text }),

  adminList: (key: string, signal?: AbortSignal) =>
    postApi({ action: 'adminList', key }, signal),

  adminStatus: (key: string, id: string, status: ItemStatus) =>
    postApi({ action: 'adminStatus', key, id, status }),

  adminDelete: (key: string, id: string) =>
    postApi({ action: 'adminDelete', key, id }),

  adminDeleteComment: (key: string, id: string) =>
    postApi({ action: 'adminDeleteComment', key, id }),
};
