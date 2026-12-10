/**
 * NullAD Lite — Popup Controller
 */

(() => {
  const body = document.body;
  const btnPower = document.getElementById("btn-power");
  const btnAbout = document.getElementById("btn-about");
  const btnOptions = document.getElementById("btn-options");
  const btnSiteToggle = document.getElementById("btn-site-toggle");
  const btnElementPicker = document.getElementById("btn-element-picker");
  const siteToggleText = document.getElementById("site-toggle-text");
  const pauseMenu = document.getElementById("pause-menu");
  const pauseOpts = document.querySelectorAll(".pause-opt");

  const statusLabel = document.getElementById("status-label");
  const siteHostnameEl = document.getElementById("site-hostname");

  const statPage = document.getElementById("stat-page");
  const statTotal = document.getElementById("stat-total");

  const toggleAds = document.getElementById("toggle-ads");
  const toggleMalware = document.getElementById("toggle-malware");
  const toggleTrackers = document.getElementById("toggle-trackers");

  let activeTabId = null;
  let activeDomain = "";
  let currentState = null;
  let currentTabCount = 0;

  function formatCompact(num) {
    const n = Number(num) || 0;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
    return n.toLocaleString("es-ES");
  }

  function extractSiteDomain(url) {
    if (!url || (!url.startsWith("http://") && !url.startsWith("https://"))) {
      return "";
    }
    try {
      return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    } catch {
      return "";
    }
  }

  function findWhitelistEntry(domain, whitelist) {
    if (!domain || !Array.isArray(whitelist)) return null;
    return (
      whitelist.find((entry) => {
        const d = typeof entry === "string" ? entry : entry?.domain;
        return d && (domain === d || domain.endsWith(`.${d}`));
      }) || null
    );
  }

  function formatPauseLabel(entry) {
    if (!entry) return "Pausado en este sitio";
    if (entry.mode === "tab") return "Pausado • Esta pestaña";
    if (entry.expiresAt) {
      const minsLeft = Math.max(1, Math.ceil((entry.expiresAt - Date.now()) / 60000));
      return `Pausado • ${minsLeft} min restantes`;
    }
    return "Pausado en este sitio";
  }

  function setSwitchState(el, checked, disabled = false) {
    el.setAttribute("aria-checked", checked ? "true" : "false");
    el.disabled = disabled;
  }

  function sendMessage(payload) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(payload, (response) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false });
          return;
        }
        resolve(response || { ok: false });
      });
    });
  }

  function render(state, tabCount) {
    currentState = state;
    currentTabCount = tabCount;

    const pauseEntry = activeDomain ? findWhitelistEntry(activeDomain, state.whitelist) : null;
    const isPausedOnSite = Boolean(pauseEntry);

    let status = "active";
    let statusText = "Protegido";

    if (!state.enabled) {
      status = "disabled";
      statusText = "Protección desactivada";
      pauseMenu.hidden = true;
    } else if (isPausedOnSite) {
      status = "paused";
      statusText = formatPauseLabel(pauseEntry);
      pauseMenu.hidden = true;
    }

    body.setAttribute("data-status", status);
    statusLabel.textContent = statusText;
    btnPower.setAttribute("aria-pressed", state.enabled ? "true" : "false");

    if (activeDomain) {
      siteHostnameEl.textContent = activeDomain;
      siteHostnameEl.title = activeDomain;
      btnSiteToggle.hidden = false;
      btnSiteToggle.disabled = !state.enabled;
      btnSiteToggle.classList.toggle("is-paused", isPausedOnSite);
      btnElementPicker.hidden = !state.enabled || isPausedOnSite;
      siteToggleText.textContent = isPausedOnSite
        ? "Reanudar en este sitio"
        : pauseMenu.hidden
          ? "Pausar en este sitio"
          : "Cancelar pausa";
    } else {
      siteHostnameEl.textContent = "Página del navegador";
      siteHostnameEl.title = "";
      btnSiteToggle.hidden = true;
      btnElementPicker.hidden = true;
      btnSiteToggle.classList.remove("is-paused");
      pauseMenu.hidden = true;
    }

    statPage.textContent = formatCompact(tabCount);
    statTotal.textContent = formatCompact(state.stats.total);

    setSwitchState(toggleAds, state.rulesets.ruleset_ads, !state.enabled);
    setSwitchState(toggleMalware, state.rulesets.ruleset_malware, !state.enabled);
    setSwitchState(toggleTrackers, state.rulesets.ruleset_trackers, !state.enabled);
  }

  async function init() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      activeTabId = tab.id;
      activeDomain = extractSiteDomain(tab.url);
    }

    const res = await sendMessage({ type: "GET_STATE", tabId: activeTabId });
    if (res.ok && res.state) {
      render(res.state, res.tabCount || 0);
    }
  }

  btnPower.addEventListener("click", async () => {
    if (!currentState) return;
    const res = await sendMessage({
      type: "SET_GLOBAL_ENABLED",
      enabled: !currentState.enabled
    });
    if (res.ok) {
      const refreshed = await sendMessage({ type: "GET_STATE", tabId: activeTabId });
      if (refreshed.ok) render(refreshed.state, refreshed.tabCount || 0);
    }
  });

  btnSiteToggle.addEventListener("click", async () => {
    if (!activeDomain || !currentState?.enabled) return;
    const pauseEntry = findWhitelistEntry(activeDomain, currentState.whitelist);

    if (pauseEntry) {
      const res = await sendMessage({
        type: "RESUME_SITE",
        domain: pauseEntry.domain || activeDomain
      });
      if (res.ok && res.state) render(res.state, currentTabCount);
    } else {
      pauseMenu.hidden = !pauseMenu.hidden;
      siteToggleText.textContent = pauseMenu.hidden ? "Pausar en este sitio" : "Cancelar pausa";
    }
  });

  pauseOpts.forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!activeDomain || !currentState?.enabled) return;
      const mode = btn.dataset.mode;
      const res = await sendMessage({
        type: "PAUSE_SITE",
        domain: activeDomain,
        mode,
        tabId: activeTabId
      });
      pauseMenu.hidden = true;
      if (res.ok && res.state) render(res.state, currentTabCount);
    });
  });

  function bindRulesetToggle(el, rulesetId) {
    el.addEventListener("click", async () => {
      if (!currentState || !currentState.enabled) return;
      const res = await sendMessage({
        type: "SET_RULESET",
        rulesetId,
        enabled: !currentState.rulesets[rulesetId]
      });
      if (res.ok && res.state) render(res.state, currentTabCount);
    });
  }

  bindRulesetToggle(toggleAds, "ruleset_ads");
  bindRulesetToggle(toggleMalware, "ruleset_malware");
  bindRulesetToggle(toggleTrackers, "ruleset_trackers");

  btnAbout.addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("options/options.html#about") });
    window.close();
  });

  btnOptions.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
    window.close();
  });

  btnElementPicker.addEventListener("click", () => {
    if (typeof activeTabId !== "number" || activeTabId < 0) return;
    chrome.tabs.sendMessage(activeTabId, { type: "START_ELEMENT_PICKER" }, () => {
      void chrome.runtime.lastError;
      window.close();
    });
  });

  init();
})();
