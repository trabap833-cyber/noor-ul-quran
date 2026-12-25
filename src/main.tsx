import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { isNativeCapacitor } from './lib/platform';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Error captured so WebView never renders a blank stuck screen
  }

  render() {
    if (this.state.hasError) {
      const isEn =
        typeof localStorage !== 'undefined' &&
        localStorage.getItem('noor_lang') === 'en';
      return (
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 bg-[#f4f6f5] dark:bg-[#071612] text-center text-[#0c1f19] dark:text-[#edf3f0]"
        >
          <p className="font-quran text-2xl text-[#064e3b] dark:text-[#ecd07d]">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <p className="text-sm max-w-sm text-[#546d64] dark:text-[#9cb5ab]">
            {isEn
              ? 'Something interrupted startup. Tap retry to open Noor-ul-Quran.'
              : 'ایپ کھلنے میں ایک عارضی مسئلہ آیا۔ دوبارہ کھولنے کے لیے نیچے بٹن دبائیں۔'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 min-h-[44px] rounded-xl bg-[#065f46] text-white text-sm font-medium cursor-pointer"
          >
            {isEn ? 'Retry' : 'دوبارہ کوشش کریں'}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const isNative = isNativeCapacitor();

if (isNative) {
  // Capacitor Android serves bundled dist/ assets directly from disk.
  // Service Workers can stall WebView startup, so unregister any old SW safely
  // without touching the user's offline audio cache (`noor-quran-audio-v1`).
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        regs.forEach((r) => {
          r.unregister().catch(() => {});
        });
      })
      .catch(() => {});
  }
  if (typeof caches !== 'undefined') {
    caches
      .keys()
      .then((keys) => {
        keys.forEach((k) => {
          if (k.startsWith('workbox-precache')) {
            caches.delete(k).catch(() => {});
          }
        });
      })
      .catch(() => {});
  }
} else if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
