'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Campaign } from '@/config/sponsors';

const empty: Campaign[] = [];
export const SponsorFeedEnabled = createContext(false);
let current: Campaign[] | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval>;
let pending: AbortController | undefined;

async function refresh() {
  if (document.hidden || pending) return;
  const controller = new AbortController();
  pending = controller;
  try {
    const res = await fetch('/api/sponsors', {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
    });
    const data = res.ok ? await res.json() : empty;
    if (!controller.signal.aborted)
      current = Array.isArray(data) ? data : empty;
  } catch {
    if (!controller.signal.aborted) current = empty;
  } finally {
    if (pending === controller) pending = undefined;
    if (!controller.signal.aborted) listeners.forEach((fn) => fn());
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void refresh();
    timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      pending?.abort();
      pending = undefined;
      current = null;
    }
  };
}
const disabled = () => () => {};
export function useLiveCampaigns(allowed: boolean) {
  const configured = useContext(SponsorFeedEnabled);
  const enabled = allowed && configured;
  return useSyncExternalStore(
    enabled ? subscribe : disabled,
    () => (enabled ? current : empty),
    () => empty,
  );
}

