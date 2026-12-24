/**
 * Through the service worker: Android Chrome refuses `new Notification`, and
 * only the worker can open the page behind a click after the tab has gone.
 */
export async function showNotification(title: string, body: string, url: string, tag?: string): Promise<boolean> {
  if (typeof Notification === "undefined" || Notification.permission !== "granted" || !("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active) return false;
  await registration.showNotification(title, { body, icon: "/icon-192.png", tag, data: { url } });
  return true;
}
