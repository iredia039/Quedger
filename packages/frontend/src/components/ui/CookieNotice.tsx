import { useEffect, useState } from 'react';

const KEY = 'store_cookie_notice_dismissed';

export function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(localStorage.getItem(KEY) !== 'yes');
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    try { localStorage.setItem(KEY, 'yes'); } catch { /* Keep the notice dismissible when storage is unavailable. */ }
    setVisible(false);
  }

  if (!visible) return null;
  return (
    <aside className="fixed bottom-4 left-4 z-30 w-[calc(100vw-8rem)] max-w-sm rounded-xl border border-border bg-white p-4 shadow-card-hover dark:border-slate-700 dark:bg-slate-800 sm:w-auto print:hidden" aria-label="Cookie notice">
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Essential cookies only</p>
      <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">Quedger uses a session cookie to keep you signed in. Your theme and this notice preference are stored in this browser. No advertising cookies are used by this service.</p>
      <button type="button" onClick={dismiss} className="btn-primary mt-3">Got it</button>
    </aside>
  );
}
