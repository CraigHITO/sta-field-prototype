/* AI drafting: sends the STA's notes to HITO's own drafting function in HITO's Azure, which applies the TSV format rules
   (api/src/prompt.js) with an AI model in HITO's Azure tenant. The STA signs in with their HITO Microsoft account
   (Entra ID, MSAL, PKCE). No secrets: the IDs and the function address are typed into Settings on the phone and kept in
   this browser only, never in the repository. */
(function () {
  "use strict";

  const CFG_KEY = "sta-ai-config-v1";
  const PENDING_KEY = "sta-ai-pending-v1";
  const FIELDS = ["tenantId", "clientId", "apiScope", "apiUrl"];
  const base = location.origin + location.pathname.replace(/[^/]*$/, "");
  let msalApp = null;

  const getConfig = () => { try { return JSON.parse(localStorage.getItem(CFG_KEY)) || {}; } catch (e) { return {}; } };
  const setConfig = (c) => { const o = {}; FIELDS.forEach((k) => { if (c[k] && String(c[k]).trim()) o[k] = String(c[k]).trim(); }); localStorage.setItem(CFG_KEY, JSON.stringify(o)); msalApp = null; };
  const clearConfig = () => { localStorage.removeItem(CFG_KEY); msalApp = null; };
  const configured = () => { const c = getConfig(); return FIELDS.every((k) => c[k]) && /^https:\/\//.test(c.apiUrl); };

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Could not load " + src)); document.head.appendChild(s); });
  }

  async function getMsal() {
    if (msalApp) return msalApp;
    if (!window.msal) await loadScript(base + "vendor/msal-browser.min.js");
    const c = getConfig();
    msalApp = new window.msal.PublicClientApplication({
      auth: { clientId: c.clientId, authority: "https://login.microsoftonline.com/" + c.tenantId, redirectUri: base + "redirect.html" },
      cache: { cacheLocation: "localStorage" }
    });
    await msalApp.initialize();
    const r = await msalApp.handleRedirectPromise();
    if (r && r.account) msalApp.setActiveAccount(r.account);
    if (!msalApp.getActiveAccount() && msalApp.getAllAccounts().length) msalApp.setActiveAccount(msalApp.getAllAccounts()[0]);
    return msalApp;
  }

  // Called once at start-up so a sign-in redirect is finished before the app routes.
  async function init() {
    if (!configured()) return null;
    try { await getMsal(); } catch (e) { console.warn("Sign-in not ready:", e); return null; }
    const p = sessionStorage.getItem(PENDING_KEY);
    if (p) { sessionStorage.removeItem(PENDING_KEY); try { return JSON.parse(p); } catch (e) { return null; } }
    return null;
  }

  const account = () => msalApp && msalApp.getActiveAccount();
  const userName = () => { const a = account(); return a ? (a.name || a.username) : ""; };

  async function signIn(pending) {
    const m = await getMsal();
    if (pending) sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    await m.loginRedirect({ scopes: [getConfig().apiScope], redirectStartPage: location.href });
  }

  async function signOut() {
    const m = await getMsal(); const a = account();
    if (a) await m.logoutRedirect({ account: a, postLogoutRedirectUri: base + "index.html#settings" });
  }

  async function token() {
    const m = await getMsal(); const a = account();
    if (!a) { const e = new Error("Not signed in"); e.code = "signin"; throw e; }
    try { return (await m.acquireTokenSilent({ scopes: [getConfig().apiScope], account: a })).accessToken; }
    catch (err) { const e = new Error("Sign-in has expired"); e.code = "signin"; throw e; }
  }

  // payload: { programme, visitDate, visitTime, location, units, phaseLine?, transcript, previousDraft?, answers? }
  async function draft(payload) {
    const res = await fetch(getConfig().apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + await token() },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout ? AbortSignal.timeout(120000) : undefined
    });
    if (res.status === 401) { const e = new Error("Sign-in has expired"); e.code = "signin"; throw e; }
    let j = null; try { j = await res.json(); } catch (e) { /* not JSON */ }
    if (!res.ok) throw new Error((j && j.error) || "HTTP " + res.status);
    return j;
  }

  window.TSVAI = { FIELDS, getConfig, setConfig, clearConfig, configured, init, signIn, signOut, userName, draft };
})();
