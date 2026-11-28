try {
  var storedTheme = localStorage.getItem('quedger_theme') || localStorage.getItem('store_theme');
  if (storedTheme === 'dark' || (!storedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
} catch {
  // Storage may be unavailable in private browsing; the app will use its default theme.
}
