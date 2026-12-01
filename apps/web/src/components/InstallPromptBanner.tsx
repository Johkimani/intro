import { Download, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'lexis_install_banner_dismissed';

// Capture beforeinstallprompt at module load so it isn't lost while on AuthView
let cachedInstallPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<(e: BeforeInstallPromptEvent | null) => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    cachedInstallPrompt = e as BeforeInstallPromptEvent;
    listeners.forEach((fn) => fn(cachedInstallPrompt));
  });
  window.addEventListener('appinstalled', () => {
    cachedInstallPrompt = null;
    listeners.forEach((fn) => fn(null));
  });
}

export function InstallPromptBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => cachedInstallPrompt
  );
  const [platformHint, setPlatformHint] = useState<'ios_safari' | 'ios_other' | 'android_manual' | null>(null);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === '1'
  );

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isStandalone || dismissed) return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isAndroid = /android/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios|duckduckgo/.test(ua);

    if (isIos) {
      setPlatformHint(isSafari ? 'ios_safari' : 'ios_other');
    } else if (isAndroid && !cachedInstallPrompt) {
      setPlatformHint('android_manual');
    }

    const onPromptChange = (ev: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(ev);
      if (ev) setPlatformHint(null);
    };
    listeners.add(onPromptChange);
    return () => {
      listeners.delete(onPromptChange);
    };
  }, [dismissed]);

  if (dismissed || (!deferredPrompt && !platformHint)) return null;

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, '1');
    setDismissed(true);
  }

  async function install() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      cachedInstallPrompt = null;
      setDeferredPrompt(null);
    }
  }

  const subtitle = deferredPrompt
    ? 'Launch as a full-screen voice coaching app'
    : platformHint === 'ios_safari'
      ? 'Tap Share (bottom bar), then "Add to Home Screen"'
      : platformHint === 'ios_other'
        ? 'Open in Safari, then tap Share → "Add to Home Screen"'
        : 'In Chrome, tap ⋮ menu → "Install app" or "Add to Home screen"';

  return (
    <div className="mb-3 rounded-2xl border border-[#E6E0D6] bg-white px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-2xs">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-[#161513] text-[#FAF8F5] flex items-center justify-center shrink-0">
          {platformHint?.startsWith('ios') ? (
            <Share className="w-4 h-4 text-[#D95D39]" />
          ) : deferredPrompt ? (
            <Download className="w-4 h-4 text-[#D95D39]" />
          ) : (
            <Smartphone className="w-4 h-4 text-[#D95D39]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold">Save Lexis as an App</div>
          <div className="text-[11px] text-[#5E5A54] leading-snug">{subtitle}</div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt && (
          <button
            type="button"
            onClick={install}
            className="px-3 py-1.5 rounded-xl bg-[#D95D39] text-white text-[11px] font-semibold cursor-pointer"
          >
            Install
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install banner"
          className="p-1 text-[#8C857B] hover:text-[#161513] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
