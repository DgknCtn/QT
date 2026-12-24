"use client";

import { useEffect } from "react";
import { DEFAULT_PREFS, dueReminders, type NotifPrefs, type ReminderFacts } from "@/lib/notifications/reminders";
import { showNotification } from "@/lib/notifications/show";
import { writeStoredValue } from "@/lib/use-stored-value";

export const PREFS_STORAGE_KEY = "qt-notification-prefs";
const FIRED_KEY = "qt-notification-fired";
const FACTS_MAX_AGE_MS = 5 * 60_000;

function loadPrefs(): NotifPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_PREFS;
}

export function savePrefs(prefs: NotifPrefs) {
  // Shared writer so useStoredValue readers (settings UI) re-render.
  writeStoredValue(PREFS_STORAGE_KEY, JSON.stringify(prefs));
}

function firedKeys(): string[] {
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function NotificationScheduler() {
  useEffect(() => {
    let facts: ReminderFacts | null = null;
    let factsAt = 0;
    let busy = false;

    async function check() {
      // Asked each minute, so a permission given in settings counts at once.
      if (busy || typeof Notification === "undefined" || Notification.permission !== "granted") return;
      busy = true;
      try {
        const prefs = loadPrefs();
        const needsFacts = prefs.dailyEnabled || prefs.newsEnabled || prefs.reviewEnabled;
        if (needsFacts && Date.now() - factsAt > FACTS_MAX_AGE_MS) {
          const res = await fetch("/api/reminders").catch(() => null);
          facts = res?.ok && !res.redirected ? await res.json() : null;
          if (facts) factsAt = Date.now();
        }
        for (const r of dueReminders(prefs, facts, new Date(), new Set(firedKeys()))) {
          if (await showNotification(r.title, r.body, r.url, r.key))
            localStorage.setItem(FIRED_KEY, JSON.stringify([...firedKeys(), r.key].slice(-60)));
        }
      } catch {
        // A reminder is never worth breaking the page for; the next minute tries again.
      } finally {
        busy = false;
      }
    }

    void check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, []);

  return null;
}
