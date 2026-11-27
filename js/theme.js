// Light/dark theme toggle shared by every page.
// The theme is stored as data-theme="light" or "dark" on <html>.
// Light is the default. The visitor's choice is remembered in the browser.
(function () {
  var STORAGE_KEY = 'theme';
  var root = document.documentElement;

  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme, button) {
    root.setAttribute('data-theme', theme);
    if (button) {
      var isDark = theme === 'dark';
      button.setAttribute('aria-pressed', String(isDark));
      button.textContent = isDark ? 'Light theme' : 'Dark theme';
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.querySelector('.theme-toggle');
    if (!button) return;

    applyTheme(currentTheme(), button);

    button.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next, button);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {
        // Storage can be blocked (e.g. private browsing); the toggle still works.
      }
    });
  });
})();
