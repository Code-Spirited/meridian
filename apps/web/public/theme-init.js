// Theme script. It runs BEFORE the page is drawn, so a dark-mode user never sees a white
// flash. It uses the saved choice if there is one, otherwise the device setting.
// It lives in its own file (not inside index.html) because the security policy forbids
// inline scripts: that is what stops injected code from running.
(function () {
  try {
    var saved = localStorage.getItem('meridian-theme');
    var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.classList.add('dark');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#121110' : '#F7F5F1';
  } catch {
    // Private browsing can block storage: then the page simply starts in light mode.
  }
})();
