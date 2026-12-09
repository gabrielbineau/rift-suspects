"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  playCue,
  unlockAudioOnGestures,
  type SoundCue,
} from "@/lib/sound/synth";

/** Sound preferences, remembered on this device. */
export interface SoundSettings {
  enabled: boolean;
  /** 0 to 1. */
  volume: number;
  /** Sound of the secret alerts (Droid order, Double-face switch). */
  secretAlerts: boolean;
}

const KEYS = {
  enabled: "rift-suspects:sound",
  volume: "rift-suspects:volume",
  secretAlerts: "rift-suspects:secret-sound",
} as const;

export const DEFAULT_VOLUME = 0.8;

const SERVER_SETTINGS: SoundSettings = {
  enabled: false,
  volume: DEFAULT_VOLUME,
  secretAlerts: true,
};

const listeners = new Set<() => void>();
let cached: SoundSettings | null = null;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseVolume(raw: string | null): number {
  const value = raw === null ? NaN : Number(raw);
  return Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : DEFAULT_VOLUME;
}

/** Same object while nothing changed, as useSyncExternalStore requires. */
function snapshot(): SoundSettings {
  const next: SoundSettings = {
    enabled: read(KEYS.enabled) !== "off",
    volume: parseVolume(read(KEYS.volume)),
    secretAlerts: read(KEYS.secretAlerts) !== "off",
  };
  if (
    !cached ||
    cached.enabled !== next.enabled ||
    cached.volume !== next.volume ||
    cached.secretAlerts !== next.secretAlerts
  )
    cached = next;
  return cached;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key && Object.values<string>(KEYS).includes(e.key)) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode without storage: the choice is not remembered.
  }
  listeners.forEach((l) => l());
}

export function setSoundEnabled(enabled: boolean): void {
  write(KEYS.enabled, enabled ? "on" : "off");
}

export function setSoundVolume(volume: number): void {
  write(KEYS.volume, String(Math.min(1, Math.max(0, volume))));
}

export function setSecretAlertSound(enabled: boolean): void {
  write(KEYS.secretAlerts, enabled ? "on" : "off");
}

/** Sound preferences of this device (sounds on by default). */
export function useSoundSettings(): SoundSettings {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER_SETTINGS);
}

/** Whether sounds are on (default) on this device. */
export function useSoundEnabled(): boolean {
  return useSoundSettings().enabled;
}

/**
 * Returns a function that plays a cue at the chosen volume, unless the player
 * turned sounds off (or, for `secret`, turned the secret alerts' sound off).
 */
export function useSound(): (cue: SoundCue) => void {
  const { enabled, volume, secretAlerts } = useSoundSettings();
  useEffect(() => unlockAudioOnGestures(), []);
  return useCallback(
    (cue: SoundCue) => {
      if (!enabled) return;
      if (cue === "secret" && !secretAlerts) return;
      playCue(cue, volume);
    },
    [enabled, volume, secretAlerts],
  );
}
