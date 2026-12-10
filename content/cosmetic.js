/**
 * AC Block — Ultra-Lightweight CSS Cosmetic Filter (document_start)
 * Inyecta una sola hoja de estilos estática sin MutationObserver ni bucles en DOM.
 */

(() => {
  const STYLE_ID = "ac-block-cosmetic";
  const SITE_STYLE_ID = "ac-block-cosmetic-site";
  const ANNOYANCES_STYLE_ID = "ac-block-annoyances";
  let currentShouldHide = false;
  let currentAnnoyances = false;
  let currentTabId = null;
  let siteCssCache = null;
  let siteCssRequested = false;

  const COSMETIC_CSS = `
    ins.adsbygoogle,
    .adsbygoogle,
    [id^="google_ads_iframe"],
    [id^="div-gpt-ad"],
    [data-ad-slot],
    [data-google-query-id],
    .ad-banner,
    .ad-container,
    .ad-wrapper,
    .ad-placeholder,
    .advertisement,
    .sponsored-content,
    .OUTBRAIN,
    [data-widget-id*="outbrain"],
    #taboola-below-article-thumbnails,
    .trc_related_container,
    .taboola-container,
    .mgbox,
    [id^="mgid"],
    .revcontent,
    .popunder,
    div.code-block[class*="code-block-"],
    .ai-viewport-1,
    .ai-viewport-2,
    .ai-viewport-3,
    .advads-widget,
    [id^="advads-"],
    [id^="ad_unit"],
    [id^="ad-slot"],
    [data-ad-unit],
    [data-ad-client],
    iframe[src*="instant-gaming.com/api/banner"],
    a[href*="ggpick.com/subscriptions/"] {
      display: none !important;
      visibility: hidden !important;
      height: 0 !important;
      min-height: 0 !important;
      overflow: hidden !important;
    }
  `;

  const ANNOYANCES_CSS = `
    #onetrust-consent-sdk,
    #onetrust-banner-sdk,
    .onetrust-pc-dark-filter,
    .qc-cmp2-container,
    #CybotCookiebotDialog,
    #CybotCookiebotDialogBodyUnderlay,
    .cc-window,
    .fc-consent-root,
    .fc-dialog-overlay,
    #didomi-host,
    .didomi-popup-backdrop,
    [id^="sp_message_container_"],
    .sp_veil,
    .osano-cm-window,
    .cky-consent-container,
    .fc-ab-root,
    .adblock-modal,
    #adblock-notice {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    html:has(#onetrust-consent-sdk, .qc-cmp2-container, #CybotCookiebotDialog, .fc-consent-root, #didomi-host, [id^="sp_message_container_"], .fc-ab-root, .adblock-modal),
    body:has(#onetrust-consent-sdk, .qc-cmp2-container, #CybotCookiebotDialog, .fc-consent-root, #didomi-host, [id^="sp_message_container_"], .fc-ab-root, .adblock-modal) {
      overflow: auto !important;
      overflow-y: auto !important;
    }
  `;

  const SITE_COSMETIC_CSS = {
    "pivigames.blog": `
      #custom-promo-popup,
      .pivi-popup-content {
        display: none !important;
        visibility: hidden !important;
      }
    `,
    "twitch.tv": `
      [data-a-target="ad-banner"],
      [data-test-selector="ad-banner-default-text"],
      .top-nav-ad,
      .directory-header-ad,
      .display-ad,
      .display-ad-banner,
      .stream-display-ad__container,
      .stream-display-ad__wrapper,
      .stream-display-ad__container-visible,
      .channel-leaderboard-ad,
      .video-player__ad-overlay,
      .pbyp-player-instance,
      [data-a-target="video-ad-label"],
      [data-a-target="video-ad-countdown"],
      [data-test-selector="sad-overlay"],
      [data-a-target="directory-ad-card"],
      .directory-ad-card,
      iframe[src*="amazon-adsystem"],
      iframe[src*="aax-"],
      iframe[title*="Advertisement" i],
      iframe[title*="Anuncio" i],
      div:has(> iframe[src*="amazon-adsystem"]),
      div:has(> [data-a-target="ad-banner"]),
      [class*="Layout-sc-"]:has(> iframe[src*="amazon-adsystem"]),
      [class*="Layout-sc-"]:has(> [data-a-target="ad-banner"]),
      .tw-tower > div:has([data-a-target="ad-badge"]),
      .tw-tower > div:has([aria-label="Anuncio"]),
      .tw-tower > div:has([aria-label="Advertisement"]) {
        display: none !important;
        visibility: hidden !important;
        height: 0 !important;
        min-height: 0 !important;
        overflow: hidden !important;
      }
    `,
    "youtube.com": `
      ytd-ad-slot-renderer,
      ytd-in-feed-ad-layout-renderer,
      ytd-banner-promo-renderer,
      ytd-promoted-sparkles-web-renderer,
      ytd-promoted-video-renderer,
      ytd-display-ad-renderer,
      ytd-companion-slot-renderer,
      ytd-action-companion-ad-renderer,
      #masthead-ad,
      #player-ads,
      .ytp-ad-overlay-container,
      .ytp-ad-message-container,
      ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
      ytd-merch-shelf-renderer,
      tp-yt-paper-dialog:has(ytd-enforcement-message-view-model) {
        display: none !important;
        visibility: hidden !important;
        height: 0 !important;
        min-height: 0 !important;
        overflow: hidden !important;
      }
    `
  };

  function getCosmeticCssForHost(hostname) {
    const normalized = String(hostname || "").replace(/^www\./, "").toLowerCase();
    if (!normalized) return COSMETIC_CSS;

    let css = COSMETIC_CSS;
    for (const [domain, siteCss] of Object.entries(SITE_COSMETIC_CSS)) {
      if (normalized === domain || normalized.endsWith(`.${domain}`)) {
        css += siteCss;
      }
    }
    return css;
  }

  function isDomainWhitelisted(hostname, whitelist, tabId) {
    if (!hostname || !Array.isArray(whitelist) || whitelist.length === 0) {
      return false;
    }
    const now = Date.now();
    const normalized = hostname.replace(/^www\./, "").toLowerCase();
    return whitelist.some((entry) => {
      if (entry && typeof entry === "object") {
        if (entry.expiresAt && entry.expiresAt <= now) {
          return false;
        }
        if (entry.mode === "tab") {
          if (typeof entry.tabId !== "number" || tabId === null || entry.tabId !== tabId) {
            return false;
          }
        }
      }
      const raw = typeof entry === "string" ? entry : entry?.domain;
      const domain = String(raw || "").replace(/^www\./, "").toLowerCase();
      return domain && (normalized === domain || normalized.endsWith(`.${domain}`));
    });
  }

  function applySiteStyle(css) {
    const existingSite = document.getElementById(SITE_STYLE_ID);
    if (!currentShouldHide || !css) {
      if (existingSite) existingSite.remove();
      return;
    }
    if (existingSite) {
      if (existingSite.textContent !== css) {
        existingSite.textContent = css;
      }
      return;
    }
    const root = document.documentElement || document.head;
    if (!root) return;
    const style = document.createElement("style");
    style.id = SITE_STYLE_ID;
    style.textContent = css;
    root.appendChild(style);
  }

  function applyAnnoyancesStyle(shouldHideAnnoyances) {
    const existing = document.getElementById(ANNOYANCES_STYLE_ID);
    if (!shouldHideAnnoyances) {
      if (existing) existing.remove();
      return;
    }
    if (!existing) {
      const root = document.documentElement || document.head;
      if (!root) return;
      const style = document.createElement("style");
      style.id = ANNOYANCES_STYLE_ID;
      style.textContent = ANNOYANCES_CSS;
      root.appendChild(style);
    }
  }

  function requestSiteCosmetic(forceRefresh = false) {
    if (!forceRefresh && siteCssCache !== null) {
      applySiteStyle(siteCssCache);
      return;
    }
    if ((!forceRefresh && siteCssRequested) || !location.hostname) return;
    siteCssRequested = true;
    chrome.runtime.sendMessage(
      { type: "GET_SITE_COSMETIC", hostname: location.hostname },
      (res) => {
        if (chrome.runtime.lastError) return;
        siteCssCache = res && res.ok && typeof res.css === "string" ? res.css : "";
        if (currentShouldHide) {
          applySiteStyle(siteCssCache);
        }
      }
    );
  }

  function applyCosmeticState(enabled, cosmeticEnabled, annoyancesEnabled, whitelist, forceRefresh = false) {
    const notPaused = enabled !== false && !isDomainWhitelisted(location.hostname, whitelist, currentTabId);
    const shouldHide = notPaused && cosmeticEnabled !== false;
    const shouldHideAnnoyances = notPaused && annoyancesEnabled !== false;

    currentShouldHide = shouldHide;
    currentAnnoyances = shouldHideAnnoyances;
    const existing = document.getElementById(STYLE_ID);

    if (shouldHide) {
      if (!existing) {
        const root = document.documentElement || document.head;
        if (root) {
          const style = document.createElement("style");
          style.id = STYLE_ID;
          style.textContent = getCosmeticCssForHost(location.hostname);
          root.appendChild(style);
        }
      }
      requestSiteCosmetic(forceRefresh);
    } else {
      if (existing) existing.remove();
      const existingSite = document.getElementById(SITE_STYLE_ID);
      if (existingSite) existingSite.remove();
    }

    applyAnnoyancesStyle(currentAnnoyances);
  }

  function syncFromStorage(forceRefresh = false) {
    chrome.storage.local.get(
      ["enabled", "cosmeticEnabled", "annoyancesEnabled", "whitelist"],
      (data) => {
        applyCosmeticState(
          data.enabled,
          data.cosmeticEnabled,
          data.annoyancesEnabled,
          data.whitelist,
          forceRefresh
        );
      }
    );
  }

  syncFromStorage(false);

  chrome.runtime.sendMessage({ type: "GET_TAB_ID" }, (res) => {
    if (chrome.runtime.lastError) return;
    if (res && res.ok && typeof res.tabId === "number") {
      currentTabId = res.tabId;
      syncFromStorage(false);
    }
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    const siteChanged = Boolean(changes.customCosmeticRules || changes.liveCosmeticSites);
    if (
      !changes.enabled &&
      !changes.cosmeticEnabled &&
      !changes.annoyancesEnabled &&
      !changes.whitelist &&
      !siteChanged
    ) {
      return;
    }
    if (siteChanged) {
      siteCssCache = null;
      siteCssRequested = false;
    }

    syncFromStorage(siteChanged);
  });
})();
