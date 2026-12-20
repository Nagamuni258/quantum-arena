// Backend API base URL. Set VITE_API_URL in .env.local (e.g. http://192.168.1.10:3000/api
// for a phone on the same Wi-Fi). Falls back to localhost for browser dev.
export const API_BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:3000/api';
