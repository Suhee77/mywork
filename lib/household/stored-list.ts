"use client";

import { useCallback, useSyncExternalStore } from "react";

import type { FamilyMember } from "@/lib/family/members";

/**
 * A list kept in this browser's localStorage. The household data never leaves
 * the device.
 */
export type StoredList<T> = {
  key: string;
  subscribe: (onChange: () => void) => () => void;
  /** null until the browser storage has been read. */
  getSnapshot: () => T[] | null;
  getServerSnapshot: () => T[] | null;
  set: (next: T[]) => void;
};

export function createStoredList<T>(key: string): StoredList<T> {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cachedValue: T[] = [];

  const read = (): T[] => {
    const raw = window.localStorage.getItem(key);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      try {
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        cachedValue = Array.isArray(parsed) ? (parsed as T[]) : [];
      } catch {
        cachedValue = [];
      }
    }
    return cachedValue;
  };

  return {
    key,
    subscribe(onChange) {
      listeners.add(onChange);
      const onStorage = (event: StorageEvent) => {
        if (event.key === key) onChange();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(onChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    getSnapshot: read,
    getServerSnapshot: () => null,
    set(next) {
      window.localStorage.setItem(key, JSON.stringify(next));
      listeners.forEach((listener) => listener());
    },
  };
}

export function useStoredList<T>(
  store: StoredList<T>
): [T[] | null, (next: T[]) => void] {
  const value = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
  const set = useCallback((next: T[]) => store.set(next), [store]);
  return [value, set];
}

export const familyMembersStore =
  createStoredList<FamilyMember>("fridge-recipe:family-members");

export const fridgeIngredientsStore = createStoredList<string>(
  "fridge-recipe:fridge-ingredients"
);
