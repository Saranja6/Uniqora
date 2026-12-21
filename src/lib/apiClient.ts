import { parseSseFrames } from '../utils/academicLogic';
import { auth } from './firebase';

let memorySessionToken: string | null = null;

export function setMemorySessionToken(token: string | null): void {
  memorySessionToken = token;
}

async function buildAuthHeaders(extra?: HeadersInit): Promise<Headers> {
  const headers = new Headers(extra);
  headers.set('X-Requested-With', 'CampusMate');

  if (!headers.has('Authorization')) {
    if (memorySessionToken) {
      headers.set('Authorization', `Bearer ${memorySessionToken}`);
    } else {
      try {
        await auth.authStateReady();
        if (auth.currentUser) {
          const idToken = await auth.currentUser.getIdToken();
          headers.set('Authorization', `Bearer ${idToken}`);
        }
      } catch {
        // Cookie session fallback handled automatically by browser
      }
    }
  }
  return headers;
}

export async function apiFetch<T>(
  url: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = await buildAuthHeaders(init.headers);

  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (payload as { error?: string }).error ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export async function apiStreamSse<TEvent extends { type?: string; error?: string }>(
  url: string,
  body: unknown,
  onEvent: (event: TEvent) => void,
): Promise<void> {
  const headers = await buildAuthHeaders({
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  });

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    credentials: 'include',
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    const message =
      (payload as { error?: string }).error ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  if (!res.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (value) {
      buffer += decoder.decode(value, { stream: !done });
      const parsed = parseSseFrames<TEvent>(buffer);
      buffer = parsed.remainder;
      for (const evt of parsed.events) {
        if (evt.type === 'error') {
          throw new Error(evt.error || 'Streaming AI error.');
        }
        onEvent(evt);
      }
    }
    if (done) {
      if (buffer.trim()) {
        const trailing = parseSseFrames<TEvent>(`${buffer}\n\n`);
        for (const evt of trailing.events) {
          if (evt.type === 'error') {
            throw new Error(evt.error || 'Streaming AI error.');
          }
          onEvent(evt);
        }
      }
      break;
    }
  }
}
