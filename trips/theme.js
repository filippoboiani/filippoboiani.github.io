// Runs before the first paint, so that a chosen theme and the right loading scene show at once. The rest is in src/theme.ts.
try {
  const theme = localStorage.getItem('theme');
  if (theme) document.documentElement.dataset.theme = theme;
  // A person whose home is the home of another person has only the trips. See findHome in src/store.ts.
  const isGuest = Object.keys(localStorage).some((key) => key.startsWith('home:') && localStorage.getItem(key) !== key.slice(5));
  document.documentElement.toggleAttribute('data-trips-only', isGuest);
} catch { /* Without storage, the device decides. */ }
