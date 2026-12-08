/* Applies the saved theme and motion settings before the page paints, so dark
   mode never flashes white. Loaded in <head> of every app page.
   Exposes window.FTTheme.apply() for the Settings page. */
window.FTTheme = (() => {
  "use strict";
  const THEMES = ["light", "dark", "system"];
  const root = document.documentElement;
  const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function read(key) {
    try {
      return localStorage.getItem(key) || "";
    } catch {
      return ""; // storage blocked: use the defaults
    }
  }

  const defaultTheme = () => (root.hasAttribute("data-app") ? "dark" : "light");

  function apply() {
    const saved = read("ft-theme");
    // App pages (<html data-app>) start dark; the home page starts light
    const theme = THEMES.includes(saved) ? saved : defaultTheme();
    const dark = theme === "dark" || (theme === "system" && Boolean(darkQuery && darkQuery.matches));
    root.dataset.theme = dark ? "dark" : "light";
    // Animations are on unless Settings says "reduce" (Off) or "device" (follow the
    // device's reduce-motion setting). Nothing saved yet means on, so a first visit
    // always gets the full scroll and text animations.
    const motion = read("ft-motion");
    root.dataset.motion = motion === "reduce" || motion === "device" ? motion : "full";
  }

  // "Match device" follows the system setting while the page is open
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener("change", apply);
  // Keep other open tabs in step when Settings changes
  window.addEventListener("storage", (event) => {
    if (event.key === "ft-theme" || event.key === "ft-motion" || event.key === null) apply();
  });

  apply();
  // A refresh starts at the top instead of jumping back to the old scroll position.
  // Jumping back while the scroll animations set up left them half-played (the home
  // page's product window stayed blurred and its tab slider measured the wrong spot).
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  // Hidden until finance/motion.js has set up the entrance (it removes this class);
  // the timeout keeps the page from staying hidden if a script fails to load.
  root.classList.add("ft-intro");
  setTimeout(() => root.classList.remove("ft-intro"), 1500);
  return { THEMES, apply, defaultTheme };
})();
