(() => {
  const measurementId = "G-GMGDXKBY2E";
  const optOutFlag = `ga-disable-${measurementId}`;
  const preferenceKey = "portfolio-cookie-preference-v1";
  const lifetimeSeconds = 180 * 24 * 60 * 60;
  const panel = document.querySelector("[data-cookie-panel]");
  const launcher = document.querySelector("[data-cookie-open]");
  const status = document.querySelector("[data-cookie-status]");
  let choice;
  let analyticsStarted = false;
  let returnFocus = null;

  window[optOutFlag] = true;
  if (!panel) return;

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(preferenceKey));
      if (saved?.expiresAt > Date.now() && ["granted", "denied"].includes(saved.value)) {
        return saved.value;
      }
    } catch {
      // A blocked storage API or an invalid record leaves measurement disabled.
    }
    return null;
  }

  function clearAnalyticsCookies() {
    const names = ["_ga", `_ga_${measurementId.slice(2)}`];
    const host = window.location.hostname;
    const roots = [""];
    if (host === "manuelrodriguesdev.com" || host === "www.manuelrodriguesdev.com") {
      roots.push(`; domain=${host}`, "; domain=manuelrodriguesdev.com");
    }

    try {
      const existing = document.cookie.split(";").map((cookie) => cookie.trim().split("=", 1)[0]);
      for (const name of names) {
        if (!existing.includes(name)) continue;
        for (const root of new Set(roots)) {
          document.cookie = `${name}=; path=/; max-age=0${root}`;
        }
      }
    } catch {
      // Some browser contexts prevent access to cookies altogether.
    }
  }

  function startAnalytics() {
    window[optOutFlag] = false;
    if (!analyticsStarted) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag("consent", "default", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied"
      });
      window.gtag("js", new Date());
    }

    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("config", measurementId, {
      cookie_expires: lifetimeSeconds,
      cookie_update: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    if (analyticsStarted) return;
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(tag);
    analyticsStarted = true;
  }

  function setPanelVisible(visible) {
    panel.hidden = !visible;
    launcher?.setAttribute("aria-expanded", String(visible));
  }

  function applyChoice(value) {
    const changed = value !== choice;
    choice = value;

    if (choice === "granted") {
      if (changed) startAnalytics();
    } else {
      window[optOutFlag] = true;
      clearAnalyticsCookies();
    }

    if (panel.hasAttribute("data-cookie-notice")) setPanelVisible(choice === null);
    if (status) {
      status.textContent = choice === "granted" ? "A medição está ativada neste navegador."
        : "A medição está desativada neste navegador.";
    }
  }

  panel.querySelectorAll("[data-cookie-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const value = button.dataset.cookieChoice;
      try {
        localStorage.setItem(preferenceKey, JSON.stringify({
          value,
          expiresAt: Date.now() + lifetimeSeconds * 1000
        }));
      } catch {
        // The choice still applies to the current page if it cannot be saved.
      }
      applyChoice(value);
      returnFocus?.focus({ preventScroll: true });
      returnFocus = null;
    });
  });

  if (launcher) {
    launcher.hidden = false;
    launcher.addEventListener("click", () => {
      returnFocus = launcher;
      setPanelVisible(true);
      panel.querySelector("button").focus({ preventScroll: true });
    });
    panel.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && returnFocus && choice !== null) {
        setPanelVisible(false);
        returnFocus.focus({ preventScroll: true });
        returnFocus = null;
      }
    });
  } else {
    panel.hidden = false;
  }

  window.addEventListener("storage", (event) => {
    if (event.key === preferenceKey || event.key === null) applyChoice(readChoice());
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) applyChoice(readChoice());
  });

  applyChoice(readChoice());
})();
