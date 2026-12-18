// Dark is the default look. A visitor's toggle choice is remembered in localStorage.
export const THEME_KEY = 'theme';
// Old keys from the time-of-day theme, cleaned up on load
export const LEGACY_THEME_KEYS = ['themeOverride', 'darkMode'];

// Runs in <head> before first paint so there is never a flash of the wrong theme.
// Mirrors readStoredTheme() in components/ThemeProvider.tsx.
export const themeInitScript = `(function () {
  try {
    var saved = localStorage.getItem('${THEME_KEY}');
    if (saved !== 'light') document.documentElement.classList.add('dark');
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();`;
