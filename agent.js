/* Connection to HITO's "TSV Write-up" Copilot Studio agent.
   The STA signs in with their HITO Microsoft account (Entra ID, MSAL, PKCE). No secrets: the tenant, app and
   agent identifiers are typed into Settings on the phone and kept in this browser only, never in the repository.
   Uses Microsoft 365 Agents SDK Copilot Studio client with the delegated CopilotStudio.Copilots.Invoke permission.
   https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/integrate-copilot-studio-web-native-apps */
(function () {
  "use strict";

  const CFG_KEY = "sta-agent-config-v1";
  const PENDING_KEY = "sta-agent-pending-v1";
  const FIELDS = ["tenantId", "clientId", "environmentId", "agentIdentifier", "directConnectUrl"];
  const base = location.origin + location.pathname.replace(/[^/]*$/, "");

  let msalApp = null, sdk = null, client = null, conversationId = null;

  const getConfig = () => { try { return JSON.parse(localStorage.getItem(CFG_KEY)) || {}; } catch (e) { return {}; } };
  const setConfig = (c) => { const o = {}; FIELDS.forEach((k) => { if (c[k] && String(c[k]).trim()) o[k] = String(c[k]).trim(); }); localStorage.setItem(CFG_KEY, JSON.stringify(o)); msalApp = null; client = null; };
  const clearConfig = () => { localStorage.removeItem(CFG_KEY); msalApp = null; client = null; };
  const configured = () => { const c = getConfig(); return !!(c.tenantId && c.clientId && (c.directConnectUrl || (c.environmentId && c.agentIdentifier))); };

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Could not load " + src)); document.head.appendChild(s); });
  }

  async function getSdk() { if (!sdk) sdk = await import(base + "vendor/copilotstudio-client.mjs"); return sdk; }

  function settings(S) {
    const c = getConfig();
    return new S.ConnectionSettings({ tenantId: c.tenantId, appClientId: c.clientId, environmentId: c.environmentId, agentIdentifier: c.agentIdentifier, directConnectUrl: c.directConnectUrl });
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

  async function scope() { const S = await getSdk(); return S.ScopeHelper.getScopeFromSettings(settings(S)); }

  // Called once at start-up so a sign-in redirect is finished before the app routes.
  async function init() {
    if (!configured()) return null;
    try { await getMsal(); } catch (e) { console.warn("Sign-in not ready:", e); return null; }
    const p = sessionStorage.getItem(PENDING_KEY);
    if (p) { sessionStorage.removeItem(PENDING_KEY); try { return JSON.parse(p); } catch (e) { return null; } }
    return null;
  }

  function account() { return msalApp && msalApp.getActiveAccount(); }
  function userName() { const a = account(); return a ? (a.name || a.username) : ""; }

  // pending: app state to restore after the sign-in page returns.
  async function signIn(pending) {
    const m = await getMsal();
    if (pending) sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    await m.loginRedirect({ scopes: [await scope()], redirectStartPage: location.href });
  }

  async function signOut() {
    const m = await getMsal(); const a = account(); client = null; conversationId = null;
    if (a) await m.logoutRedirect({ account: a, postLogoutRedirectUri: base + "index.html#settings" });
  }

  async function token() {
    const m = await getMsal(); const a = account();
    if (!a) { const e = new Error("Not signed in"); e.code = "signin"; throw e; }
    try { return (await m.acquireTokenSilent({ scopes: [await scope()], account: a })).accessToken; }
    catch (err) { const e = new Error("Sign-in has expired"); e.code = "signin"; e.cause = err; throw e; }
  }

  const replyText = (acts) => acts.filter((a) => a.type === "message" && a.text).map((a) => a.text).join("\n\n");

  function withTimeout(p, ms) {
    return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("The agent took too long to reply")), ms))]);
  }

  // Starts a fresh conversation for each visit, so one visit never leaks into another.
  async function draft(message) {
    const S = await getSdk();
    client = new S.CopilotStudioClient(settings(S), await token());
    const start = await withTimeout(client.startConversationAsync(true), 30000);
    conversationId = (start.find((a) => a.conversation && a.conversation.id) || {}).conversation;
    conversationId = conversationId ? conversationId.id : undefined;
    const acts = await withTimeout(client.askQuestionAsync(message, conversationId), 120000);
    return replyText(acts);
  }

  // Follow-up in the same conversation, so the agent reissues only the sections it changes.
  async function followUp(message) {
    if (!client) throw new Error("No agent conversation is open");
    const acts = await withTimeout(client.askQuestionAsync(message, conversationId), 120000);
    return replyText(acts);
  }

  window.TSVAgent = { FIELDS, getConfig, setConfig, clearConfig, configured, init, signIn, signOut, userName, draft, followUp };
})();
