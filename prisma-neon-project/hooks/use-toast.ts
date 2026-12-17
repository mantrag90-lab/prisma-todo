"use client";

import { useSyncExternalStore } from "react";

export type ToastVariant = "default" | "destructive";

export interface ToastInput {
  title?: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

export interface ToastMessage extends ToastInput {
  id: string;
}

const TOAST_LIMIT = 5;
const DEFAULT_TOAST_DURATION = 4000;

let toastCount = 0;
let toastsState: ToastMessage[] = [];
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export function dismissToast(id?: string) {
  if (id === undefined) {
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
    timers.clear();
    toastsState = [];
  } else {
    const timer = timers.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.delete(id);
    }
    toastsState = toastsState.filter((item) => item.id !== id);
  }
  emitChange();
}

export function toast(input: ToastInput) {
  toastCount = (toastCount + 1) % Number.MAX_SAFE_INTEGER;
  const id = String(toastCount);
  const duration = input.duration ?? DEFAULT_TOAST_DURATION;

  const newToast: ToastMessage = {
    ...input,
    id,
    variant: input.variant ?? "default",
  };

  toastsState = [newToast, ...toastsState].slice(0, TOAST_LIMIT);
  emitChange();

  if (duration > 0) {
    const timer = setTimeout(() => {
      dismissToast(id);
    }, duration);
    timers.set(id, timer);
  }

  return {
    id,
    dismiss: () => dismissToast(id),
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return toastsState;
}

const EMPTY_TOASTS: ToastMessage[] = [];

function getServerSnapshot() {
  return EMPTY_TOASTS;
}

export function useToast() {
  const toasts = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  return {
    toasts,
    toast,
    dismiss: dismissToast,
  };
}
