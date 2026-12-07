'use client';

import { adsterraEnabled } from '@/lib/adsense';
import React, {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
} from 'react';

export type ConsentChoice = 'accepted' | 'declined';

interface ConsentContextValue {
  /** null = no choice recorded yet (or not read from storage yet) */
  consent: ConsentChoice | null;
  /** true once we've checked localStorage - avoids flashing the banner
   * before we know whether a choice was already made. */
  isLoaded: boolean;
  allowBanners: boolean;
  accept: (allowBanners?: boolean) => void;
  decline: () => void;
  adsOnly: () => void;
  /** Reopen the choice - e.g. a "Cookie preferences" link in the footer. */
  reset: () => void;
}

const BANNER_KEY = 'swiftconverterhub-adsterra';
const STORAGE_KEY = adsterraEnabled
  ? 'swiftconverterhub-analytics-with-adsterra'
  : 'swiftconverterhub-consent';

const ConsentContext = createContext<ConsentContextValue | null>(null);

// --- localStorage as an external store ---------------------------------
// Read via useSyncExternalStore instead of useEffect+useState: localStorage
// isn't available during SSR, and this keeps the read/write in sync with
// React without a setState-in-effect render cascade.

let listeners: (() => void)[] = [];

function notifyListeners() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
    window.removeEventListener('storage', listener);
  };
}

function readConsent(key: string = STORAGE_KEY): ConsentChoice | null {
  try {
    const stored = window.localStorage.getItem(key);
    return stored === 'accepted' || stored === 'declined' ? stored : null;
  } catch {
    // localStorage unavailable (private browsing, disabled, etc). Treat
    // as undecided - non-essential scripts simply stay off this session.
    return null;
  }
}

function writeConsent(value: ConsentChoice | null, banners = false) {
  try {
    if (banners) {
      window.localStorage.setItem(BANNER_KEY, 'accepted');
    } else {
      window.localStorage.removeItem(BANNER_KEY);
    }
    if (value === null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, value);
    }
  } catch {
    // Choice still applies for this session even if it can't be saved.
  }
  notifyListeners();
}

function subscribeOnce() {
  return () => {};
}

/**
 * Gates optional analytics (Microsoft Clarity) behind an explicit user
 * choice. Shows a consent banner first; essential features are unaffected,
 * but Clarity only loads once the user accepts. Ad-related consent
 * (Google AdSense) is handled separately by Google's own on-page consent
 * messages configured in Privacy & messaging, not by this context.
 */
export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const consent = useSyncExternalStore(subscribe, readConsent, () => null);
  // True once hydrated on the client - the server snapshot is always false.
  const isLoaded = useSyncExternalStore(
    subscribeOnce,
    () => true,
    () => false,
  );

  const allowBanners = useSyncExternalStore(
    subscribe,
    () => readConsent(BANNER_KEY) === 'accepted',
    () => false,
  );
  const accept = useCallback((banners = false) => writeConsent('accepted', banners), []);
  const adsOnly = useCallback(() => writeConsent('declined', true), []);
  const decline = useCallback(() => writeConsent('declined'), []);
  const reset = useCallback(() => writeConsent(null), []);

  return (
    <ConsentContext.Provider
      value={{ consent, isLoaded, allowBanners, accept, decline, adsOnly, reset }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext);
  if (!ctx) {
    throw new Error('useConsent must be used within a <ConsentProvider>');
  }
  return ctx;
}
