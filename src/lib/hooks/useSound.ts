"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  playCue,
  unlockAudioOnFirstGesture,
  type SoundCue,
} from "@/lib/sound/synth";

const STORAGE_KEY = "rift-suspects:sound";
const listeners = new Set<() => void>();

function readEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Private mode without storage: the choice lasts until the page closes.
  }
  listeners.forEach((l) => l());
}

/** Whether sounds are on (default) on this device. */
export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, readEnabled, () => false);
}

/** Returns a function that plays a cue, unless the player turned sounds off. */
export function useSound(): (cue: SoundCue) => void {
  const enabled = useSoundEnabled();
  useEffect(() => unlockAudioOnFirstGesture(), []);
  return useCallback(
    (cue: SoundCue) => {
      if (enabled) playCue(cue);
    },
    [enabled],
  );
}
