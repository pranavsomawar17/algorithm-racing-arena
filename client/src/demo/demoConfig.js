export function isDemoMode() {
  if (import.meta.env.VITE_DEMO_MODE === 'true') return true;
  if (import.meta.env.VITE_DEMO_MODE === 'false') return false;
  if (import.meta.env.VITE_API_URL) return false;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    return host !== 'localhost' && host !== '127.0.0.1';
  }
  return false;
}
