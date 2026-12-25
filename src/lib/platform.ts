/**
 * Detects whether the app is running inside a native Capacitor Android/iOS WebView
 * rather than a regular web browser / installed PWA.
 */
export function isNativeCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (
    window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        getPlatform?: () => string;
      };
    }
  ).Capacitor;

  if (cap?.isNativePlatform && typeof cap.isNativePlatform === 'function') {
    try {
      return Boolean(cap.isNativePlatform());
    } catch {
      return false;
    }
  }
  if (cap?.getPlatform && typeof cap.getPlatform === 'function') {
    try {
      const p = cap.getPlatform();
      return p === 'android' || p === 'ios';
    } catch {
      return false;
    }
  }
  // Fallback check for Capacitor Android localhost WebView with no SW needed
  return (
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'ionic:'
  );
}
