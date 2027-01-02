/* Podium – Login Screen, Google Auth, Organizations, Server Sessions/Projects & Usage Telemetry.
   Activates automatically when served by the Podium Node.js backend
   (window.STAGEPLAN_CONFIG.backendEnabled === true).
   Gracefully stays inactive on static hosts like GitHub Pages. */
(function () {
  "use strict";

  const cfg = window.STAGEPLAN_CONFIG || {};
  if (!cfg.backendEnabled || location.protocol === "file:") return;

  const TXT = {
    en: {
      "cl.title": "Account & Organizations",
      "cl.btn": "Account",
      "cl.gateTitle": "Welcome to Podium",
      "cl.gateSub": "Sign in with Google to save projects on the server, collaborate with your organization, and access your work from any device.",
      "cl.guest": "Continue as guest (local browser only)",
      "cl.guestPill": "Guest · Sign in",
      "cl.mmServer": "Server ({ws})",
      "cl.mmOpenServer": "Open from server…",
      "cl.mmSaveServer": "Save to server",
      "cl.mmSignIn": "Sign in with Google…",
      "cl.wsProjects": "Open workspace projects…",
      "cl.wsAdminPanel": "Manage organizations (Admin)",
      "cl.guestHint": "You can sign in later from the Account button.",
      "cl.intro": "Sign in with Google to keep your session active and save projects and presets directly on this server or share them with your organization.",
      "cl.login": "Sign in with Google",
      "cl.devLogin": "Local Dev Login",
      "cl.notConfigured": "Google sign-in is not configured yet on the server (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).",
      "cl.signedIn": "Signed in as {who}",
      "cl.admin": "Admin & Stats",
      "cl.logout": "Sign out",
      "cl.workspace": "Workspace",
      "cl.personal": "Personal",
      "cl.orgBadge": "Admin",
      "cl.manageMembers": "Manage members",
      "cl.hideMembers": "Hide members",
      "cl.membersTitle": "Organization members",
      "cl.memberEmail": "Member email",
      "cl.roleMember": "Member",
      "cl.roleAdmin": "Admin",
      "cl.addMember": "Add",
      "cl.makeAdmin": "Make Admin",
      "cl.makeMember": "Set Member",
      "cl.remove": "Remove",
      "cl.joined": "Active",
      "cl.pending": "Pending sign-in",
      "cl.current": "Current project",
      "cl.conflict": "“{name}” was modified on another device ({date}). Automatic saving is paused.",
      "cl.force": "Overwrite server version",
      "cl.openRemote": "Open server version",
      "cl.linked": "Linked to “{name}”.",
      "cl.savedAt": "Saved at {time}.",
      "cl.dirty": "Unsaved changes.",
      "cl.clean": "Up to date.",
      "cl.notYet": "This project is not saved on the server yet.",
      "cl.fileName": "Project name",
      "cl.save": "Save to server",
      "cl.saveAs": "Save as new",
      "cl.unlink": "Unlink",
      "cl.auto": "Save automatically to the server after every change",
      "cl.list": "Projects in {ws}",
      "cl.refresh": "Refresh",
      "cl.loading": "Loading projects…",
      "cl.empty": "No projects saved in this workspace yet.",
      "cl.rowMeta": "{n} musicians · modified {date}{by}",
      "cl.rowMetaCur": "open now · {n} musicians · modified {date}{by}",
      "cl.by": " by {email}",
      "cl.open": "Open",
      "cl.del": "Delete",
      "cl.confirm": "Confirm",
      "cl.presets": "Personal presets",
      "cl.presetsHint": "Save or load your custom ensembles, layouts and stages on the server.",
      "cl.psave": "Save presets to server",
      "cl.pload": "Load presets from server",
      "cl.unsavedOpen": "The current project has unsaved changes. Press “Open” again to continue anyway.",
      "cl.copySuffix": " (copy)",
      "cl.busy.save": "Saving to server…",
      "cl.busy.open": "Opening from server…",
      "cl.busy.refresh": "Refreshing list…",
      "cl.busy.delete": "Deleting…",
      "cl.busy.psave": "Saving presets…",
      "cl.busy.pload": "Loading presets…",
      "cl.ok.saved": "Project saved to server",
      "cl.ok.savedNew": "New project saved to server",
      "cl.ok.forced": "Server version overwritten",
      "cl.ok.openedRemote": "Opened server version",
      "cl.ok.opened": "Project opened from server",
      "cl.ok.deleted": "Project deleted",
      "cl.ok.psaved": "Presets saved to server",
      "cl.ok.ploaded": "Presets loaded from server",
      "cl.ok.logout": "Signed out.",
      "cl.ok.unlinked": "Project unlinked from server.",
      "cl.ok.memberAdded": "Member added to organization.",
      "cl.ok.memberUpdated": "Member role updated.",
      "cl.ok.memberRemoved": "Member removed from organization.",
      "cl.err.auth": "Session expired: sign in again.",
      "cl.err.conflict": "The project on the server is newer: choose whether to overwrite it or open it.",
      "cl.err.nopreset": "No presets saved on the server yet.",
      "cl.err.invalid": "Invalid data.",
      "cl.err.lastAdmin": "Cannot remove or demote the last admin of the organization.",
      "cl.err.generic": "Operation failed. Check your connection.",
      "cl.err.oauth": "Google sign-in could not be completed.",
      "cl.st.saved": "saved at {time}",
      "cl.st.opened": "opened from server",
      "cl.st.linked": "connected",
      "cl.st.saving": "saving…",
      "cl.st.conflict": "conflict with another device",
      "cl.st.error": "sync error",
    },
    it: {
      "cl.title": "Account e Organizzazioni",
      "cl.btn": "Account",
      "cl.gateTitle": "Benvenuto in Podium",
      "cl.gateSub": "Accedi con Google per salvare i tuoi progetti sul server, collaborare con la tua organizzazione e ritrovare le sessioni da qualsiasi dispositivo.",
      "cl.guest": "Continua come ospite (solo browser locale)",
      "cl.guestPill": "Ospite · Accedi",
      "cl.mmServer": "Server ({ws})",
      "cl.mmOpenServer": "Apri dal server…",
      "cl.mmSaveServer": "Salva sul server",
      "cl.mmSignIn": "Accedi con Google…",
      "cl.wsProjects": "Apri progetti spazio attivo…",
      "cl.wsAdminPanel": "Gestione organizzazioni (Admin)",
      "cl.guestHint": "Potrai accedere in qualsiasi momento dal pulsante Account.",
      "cl.intro": "Accedi con Google per mantenere attiva la sessione e salvare progetti e preset sul server o condividerli con la tua organizzazione.",
      "cl.login": "Accedi con Google",
      "cl.devLogin": "Accesso Dev locale",
      "cl.notConfigured": "L’accesso Google non è ancora configurato sul server (imposta GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET).",
      "cl.signedIn": "Collegato come {who}",
      "cl.admin": "Admin e Statistiche",
      "cl.logout": "Disconnetti",
      "cl.workspace": "Spazio di lavoro",
      "cl.personal": "Personale",
      "cl.orgBadge": "Admin",
      "cl.manageMembers": "Gestisci membri",
      "cl.hideMembers": "Nascondi membri",
      "cl.membersTitle": "Membri dell’organizzazione",
      "cl.memberEmail": "Email del membro",
      "cl.roleMember": "Membro",
      "cl.roleAdmin": "Admin",
      "cl.addMember": "Aggiungi",
      "cl.makeAdmin": "Rendi Admin",
      "cl.makeMember": "Imposta Membro",
      "cl.remove": "Rimuovi",
      "cl.joined": "Attivo",
      "cl.pending": "In attesa di accesso",
      "cl.current": "Progetto attuale",
      "cl.conflict": "“{name}” è stato modificato da un altro dispositivo ({date}). Il salvataggio automatico è sospeso.",
      "cl.force": "Sovrascrivi sul server",
      "cl.openRemote": "Apri versione del server",
      "cl.linked": "Collegato a “{name}”.",
      "cl.savedAt": "Salvato alle {time}.",
      "cl.dirty": "Modifiche non salvate.",
      "cl.clean": "Aggiornato.",
      "cl.notYet": "Questo progetto non è ancora salvato sul server.",
      "cl.fileName": "Nome del progetto",
      "cl.save": "Salva sul server",
      "cl.saveAs": "Salva come nuovo",
      "cl.unlink": "Scollega",
      "cl.auto": "Salvataggio automatico sul server a ogni modifica",
      "cl.list": "Progetti in {ws}",
      "cl.refresh": "Aggiorna",
      "cl.loading": "Caricamento progetti…",
      "cl.empty": "Nessun progetto salvato in questo spazio di lavoro.",
      "cl.rowMeta": "{n} musicisti · modificato il {date}{by}",
      "cl.rowMetaCur": "aperto ora · {n} musicisti · modificato il {date}{by}",
      "cl.by": " da {email}",
      "cl.open": "Apri",
      "cl.del": "Elimina",
      "cl.confirm": "Conferma",
      "cl.presets": "Preset personali",
      "cl.presetsHint": "Salva o carica formazioni, disposizioni e palchi personalizzati sul server.",
      "cl.psave": "Salva preset sul server",
      "cl.pload": "Carica preset dal server",
      "cl.unsavedOpen": "Il progetto attuale ha modifiche non salvate. Premi di nuovo “Apri” per continuare comunque.",
      "cl.copySuffix": " (copia)",
      "cl.busy.save": "Salvataggio sul server…",
      "cl.busy.open": "Apertura dal server…",
      "cl.busy.refresh": "Aggiornamento elenco…",
      "cl.busy.delete": "Eliminazione…",
      "cl.busy.psave": "Salvataggio preset…",
      "cl.busy.pload": "Caricamento preset…",
      "cl.ok.saved": "Progetto salvato sul server",
      "cl.ok.savedNew": "Nuovo progetto salvato sul server",
      "cl.ok.forced": "Versione del server sovrascritta",
      "cl.ok.openedRemote": "Aperta la versione del server",
      "cl.ok.opened": "Progetto aperto dal server",
      "cl.ok.deleted": "Progetto eliminato",
      "cl.ok.psaved": "Preset salvati sul server",
      "cl.ok.ploaded": "Preset caricati dal server",
      "cl.ok.logout": "Disconnesso.",
      "cl.ok.unlinked": "Progetto scollegato dal server.",
      "cl.ok.memberAdded": "Membro aggiunto all’organizzazione.",
      "cl.ok.memberUpdated": "Ruolo membro aggiornato.",
      "cl.ok.memberRemoved": "Membro rimosso dall’organizzazione.",
      "cl.err.auth": "Sessione scaduta: accedi di nuovo.",
      "cl.err.conflict": "Il progetto sul server è più recente: scegli se sovrascriverlo o aprirlo.",
      "cl.err.nopreset": "Sul server non ci sono ancora preset salvati.",
      "cl.err.invalid": "Dati non validi.",
      "cl.err.lastAdmin": "Impossibile rimuovere o declassare l’ultimo amministratore dell’organizzazione.",
      "cl.err.generic": "Operazione non riuscita. Controlla la connessione.",
      "cl.err.oauth": "Impossibile completare l’accesso con Google.",
      "cl.st.saved": "salvato alle {time}",
      "cl.st.opened": "aperto dal server",
      "cl.st.linked": "collegato",
      "cl.st.saving": "salvataggio…",
      "cl.st.conflict": "conflitto con un altro dispositivo",
      "cl.st.error": "errore di sincronizzazione",
    },
  };

  Object.keys(I18N).forEach((l) => Object.assign(I18N[l], TXT[l] || TXT.en));

  const ls = {
    get: (k) => { try { return localStorage.getItem("stageplan-cloud-" + k); } catch (_) { return null; } },
    set: (k, v) => { try { if (v == null) localStorage.removeItem("stageplan-cloud-" + k); else localStorage.setItem("stageplan-cloud-" + k, v); } catch (_) {} },
  };
  const ss = {
    get: (k) => { try { return sessionStorage.getItem("podium-" + k); } catch (_) { return null; } },
    set: (k, v) => { try { if (v == null) sessionStorage.removeItem("podium-" + k); else sessionStorage.setItem("podium-" + k, v); } catch (_) {} },
  };

  const C = {
    user: null,
    orgs: [],
    activeOrgId: ls.get("org") || null, // null = Personal
    showMembers: false,
    members: [],
    canManageMembers: false,
    googleAuthEnabled: false,
    devAuthEnabled: false,
    authLoaded: false,
    link: (() => { try { return JSON.parse(ls.get("link") || "null"); } catch (_) { return null; } })(),
    idleLink: null,
    auto: ls.get("auto") !== "0",
    projects: null,
    lastSnap: null,
    conflict: null,
    busy: "",
    msg: "",
    msgKind: "",
    confirmDel: null,
    opening: false,
    timer: 0,
    status: "off",
    statusKey: "",
    statusArg: null,
  };

  const USER_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
  const ORG_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 10h.01M15 10h.01"/></svg>`;
  const CHEV_ICON = `<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 8 4 4 4-4"/></svg>`;
  const SAVE_ICON = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 3h10l3 3v11H4z"/><path d="M7 3v5h6V3M7 17v-5h7v5"/></svg>`;
  const OPEN_ICON = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 5h5l2 2h7v9H3z"/></svg>`;
  const G_LOGO = `<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

  const css = document.createElement("style");
  css.textContent = `
    .cl-ava{ width:22px; height:22px; border-radius:50%; object-fit:cover; }
    .cl-admin-link{ font-size:12.5px; color:var(--accent); text-decoration:none; font-weight:600; margin-right:6px; }
    .cl-admin-link:hover{ text-decoration:underline; }
    .cl-org-pill{
      display:inline-flex; align-items:center; gap:6px; height:32px; padding:0 10px;
      border-radius:99px; border:1px solid var(--line); background:var(--panel2);
      color:var(--ink); font-size:13px; font-weight:600; white-space:nowrap; max-width:210px;
    }
    .cl-org-pill:hover{ border-color:var(--muted); }
    .cl-org-pill svg:first-child{ width:15px; height:15px; flex:none; color:var(--accent); }
    .cl-org-pill .nm{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .cl-org-pill .tag{ font-size:10.5px; padding:1px 5px; border-radius:99px; background:var(--accent-soft); color:var(--accent); font-weight:700; }
    .cl-org-pill.guest{ font-weight:500; color:var(--muted); }
    .cl-org-pill.guest svg:first-child{ color:var(--muted); }
    .cl-acct-btn{
      display:inline-flex; align-items:center; gap:7px; height:32px; padding:0 10px;
      border-radius:99px; border:1px solid var(--line); background:var(--panel2);
      color:var(--ink); font-size:13px; font-weight:500; white-space:nowrap;
    }
    .cl-acct-btn:hover{ border-color:var(--muted); }
    .cl-acct-btn .dr-ico svg{ width:16px; height:16px; }
    .cl-check{ width:14px; text-align:center; color:var(--accent); font-weight:700; }
    @media (max-width:720px){ .cl-org-pill{ max-width:140px; } .cl-org-pill .tag, .cl-acct-btn .tl{ display:none; } }
    .cl-ws-bar{ display:flex; flex-wrap:wrap; gap:6px; margin:8px 0 4px; }
    .cl-ws{ display:inline-flex; align-items:center; gap:6px; height:30px; padding:0 11px; border-radius:99px; border:1px solid var(--line); background:var(--panel2); color:var(--ink); font-size:12.5px; font-weight:500; cursor:pointer; }
    .cl-ws.on{ background:var(--accent); color:#fff; border-color:var(--accent); }
    .cl-ws .tag{ font-size:10.5px; padding:1px 5px; border-radius:99px; background:rgba(0,0,0,.1); }
    .cl-ws.on .tag{ background:rgba(255,255,255,.22); }
    .cl-mem-panel{ background:var(--panel2); border:1px solid var(--line); border-radius:10px; padding:10px 12px; margin-top:10px; }
    .cl-mem-form{ display:flex; gap:6px; flex-wrap:wrap; margin:8px 0; }
    .cl-mem-form .inp{ flex:1; min-width:160px; }
    .cl-mem-form select{ height:34px; border-radius:8px; border:1px solid var(--line); background:var(--panel); color:var(--ink); padding:0 8px; font-size:13px; }
    #podiumLoginGate{
      position:fixed; inset:0; z-index:9999; display:none; align-items:center; justify-content:center; padding:20px;
      background:color-mix(in srgb, var(--bg, #f5f3ee) 88%, #000 12%); backdrop-filter:blur(6px);
    }
    #podiumLoginGate.on{ display:flex; }
    .cl-gate-card{
      width:100%; max-width:420px; background:var(--panel, #fff); border:1px solid var(--line, #ddd);
      border-radius:16px; padding:30px 26px; text-align:center; box-shadow:0 18px 48px rgba(0,0,0,.14);
    }
    .cl-gate-card h1{ margin:0 0 8px; font-size:24px; letter-spacing:-0.02em; }
    .cl-gate-card p.sub{ margin:0 0 22px; color:var(--muted, #666); font-size:14px; line-height:1.5; }
    .cl-gate-actions{ display:flex; flex-direction:column; gap:10px; align-items:center; }
    .cl-gate-actions .gbtn{ width:100%; justify-content:center; text-decoration:none; }
    .cl-gate-actions .btn{ width:100%; justify-content:center; height:38px; }
    .cl-gate-hint{ margin:14px 0 0; font-size:12px; color:var(--muted, #666); }
    @media (max-width:599px){ .tools.more-open #bCloud .tl{ display:inline; } }
  `;
  document.head.appendChild(css);

  /* ---------- Full-screen Login Gate ---------- */
  const gate = document.createElement("div");
  gate.id = "podiumLoginGate";
  gate.setAttribute("role", "dialog");
  gate.setAttribute("aria-modal", "true");
  document.body.appendChild(gate);

  function renderGate() {
    if (!C.authLoaded || C.user || ss.get("guest") === "1") {
      gate.classList.remove("on");
      return;
    }
    gate.innerHTML = `<div class="cl-gate-card">
      <h1>${esc(t("cl.gateTitle"))}</h1>
      <p class="sub">${esc(t("cl.gateSub"))}</p>
      <div class="cl-gate-actions">
        ${C.googleAuthEnabled
          ? `<a class="gbtn" href="/auth/google">${G_LOGO}${esc(t("cl.login"))}</a>`
          : `<div class="dr-msg warn" style="width:100%;margin:0">${esc(t("cl.notConfigured"))}</div>`}
        ${C.devAuthEnabled ? `<button class="btn primary" data-g="devlogin">${esc(t("cl.devLogin"))}</button>` : ""}
        <button class="btn" data-g="guest">${esc(t("cl.guest"))}</button>
      </div>
      <p class="cl-gate-hint">${esc(t("cl.guestHint"))}</p>
    </div>`;
    gate.classList.add("on");
  }

  gate.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-g]");
    if (!b) return;
    if (b.dataset.g === "guest") {
      ss.set("guest", "1");
      renderGate();
    } else if (b.dataset.g === "devlogin") {
      const email = prompt("Email locale (es. admin@localhost):", "admin@localhost");
      if (!email) return;
      await fetch("/auth/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: email.split("@")[0] }),
      });
      ss.set("guest", null);
      await refreshAuth();
    }
  });

  /* ---------- Toolbar button, Org Switcher, Main Menu Server Slot & Account Modal ---------- */
  const acctSlot = document.getElementById("acctSlot");
  const orgSlot = document.getElementById("orgSlot");
  const mmServerSlot = document.getElementById("mmServerSlot");

  const btn = document.createElement("button");
  btn.className = acctSlot ? "cl-acct-btn" : "tb sec2";
  btn.id = "bCloud";
  btn.innerHTML = `<span class="dr-ico">${USER_ICON}<i class="dr-dot" id="clDot"></i></span><span class="tl" id="clBtnLabel"></span>`;
  if (acctSlot) {
    acctSlot.appendChild(btn);
  } else {
    const anchor = document.getElementById("bDrive") || document.getElementById("bHelp");
    anchor.parentNode.insertBefore(btn, anchor);
  }

  let orgMenuOpen = false;
  function setOrgMenu(on) {
    orgMenuOpen = Boolean(on);
    const pop = document.getElementById("orgMenuPop");
    const pill = document.getElementById("bOrgPill");
    if (pop) pop.classList.toggle("on", orgMenuOpen);
    if (pill) pill.setAttribute("aria-expanded", orgMenuOpen ? "true" : "false");
  }
  document.addEventListener("pointerdown", (e) => {
    if (orgMenuOpen && !e.target.closest("#orgSlot")) setOrgMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && orgMenuOpen) setOrgMenu(false);
  });

  function renderTopChrome() {
    const org = activeOrg();
    const wsName = org ? org.name : t("cl.personal");

    // 1. Organization pill next to logo
    if (orgSlot) {
      if (!C.user) {
        orgSlot.innerHTML = `<button class="cl-org-pill guest" id="bOrgGuest" type="button">${USER_ICON}<span class="nm">${esc(t("cl.guestPill"))}</span></button>`;
        const gb = document.getElementById("bOrgGuest");
        if (gb) gb.onclick = () => { ss.set("guest", null); renderGate(); };
      } else {
        const canManage = Boolean(org && (org.role === "admin" || C.user.isAdmin));
        orgSlot.innerHTML = `
          <button class="cl-org-pill" id="bOrgPill" type="button" aria-haspopup="menu" aria-expanded="${orgMenuOpen ? "true" : "false"}" title="${esc(wsName)}">
            ${org ? ORG_ICON : USER_ICON}
            <span class="nm">${esc(wsName)}</span>
            ${org && org.role === "admin" ? `<span class="tag">${esc(t("cl.orgBadge"))}</span>` : ""}
            ${CHEV_ICON}
          </button>
          <div class="menu-pop${orgMenuOpen ? " on" : ""}" id="orgMenuPop" role="menu">
            <div class="mm-sec">
              <div class="mm-lbl">${esc(t("cl.workspace"))}</div>
              <button class="mm-item" data-om="ws" data-id="" role="menuitem"><span class="cl-check">${!C.activeOrgId ? "✓" : ""}</span><span>${esc(t("cl.personal"))}</span></button>
              ${C.orgs.map((o) => `<button class="mm-item" data-om="ws" data-id="${esc(o.id)}" role="menuitem"><span class="cl-check">${C.activeOrgId === o.id ? "✓" : ""}</span><span>${esc(o.name)}</span>${o.role === "admin" ? `<span class="mm-sub">${esc(t("cl.orgBadge"))}</span>` : ""}</button>`).join("")}
            </div>
            <div class="mm-sec">
              <button class="mm-item" data-om="projects" role="menuitem">${OPEN_ICON}<span>${esc(t("cl.wsProjects"))}</span></button>
              ${canManage ? `<button class="mm-item" data-om="members" role="menuitem">${USER_ICON}<span>${esc(t("cl.manageMembers"))}</span></button>` : ""}
              ${C.user.isAdmin ? `<a class="mm-item" href="/admin" role="menuitem" style="text-decoration:none">${ORG_ICON}<span>${esc(t("cl.wsAdminPanel"))}</span></a>` : ""}
            </div>
          </div>`;

        document.getElementById("bOrgPill").onclick = () => setOrgMenu(!orgMenuOpen);
        document.getElementById("orgMenuPop").addEventListener("click", (ev) => {
          const item = ev.target.closest("[data-om]");
          if (!item) return;
          setOrgMenu(false);
          const act = item.dataset.om;
          if (act === "ws") {
            setActiveOrg(item.dataset.id || null);
            C.projects = null;
            renderTopChrome();
            render();
            refreshList().catch(handleErr);
          } else if (act === "projects") {
            openModal();
          } else if (act === "members") {
            C.showMembers = true;
            openModal();
            loadMembers().catch(handleErr);
          }
        });
      }
    }

    // 2. Server section inside Main Menu (under the clickable logo)
    if (mmServerSlot) {
      mmServerSlot.hidden = false;
      if (!C.user) {
        mmServerSlot.innerHTML = `
          <div class="mm-lbl">Server</div>
          <button class="mm-item" data-ms="login" role="menuitem">${USER_ICON}<span>${esc(t("cl.mmSignIn"))}</span></button>`;
      } else {
        mmServerSlot.innerHTML = `
          <div class="mm-lbl">${esc(t("cl.mmServer", { ws: wsName }))}</div>
          <button class="mm-item" data-ms="open" role="menuitem">${OPEN_ICON}<span>${esc(t("cl.mmOpenServer"))}</span></button>
          <button class="mm-item" data-ms="save" role="menuitem">${SAVE_ICON}<span>${esc(t("cl.mmSaveServer"))}</span></button>`;
      }
    }
  }

  if (mmServerSlot) {
    mmServerSlot.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ms]");
      if (!b) return;
      if (window.closeMainMenu) window.closeMainMenu();
      const act = b.dataset.ms;
      if (act === "login") {
        ss.set("guest", null);
        renderGate();
      } else if (act === "open") {
        openModal();
      } else if (act === "save") {
        const sameWs = C.link && (C.link.orgId || null) === (C.activeOrgId || null);
        if (C.user && sameWs) {
          run("cl.busy.save", () => saveProject({}).then(refreshList), "cl.ok.saved");
        } else {
          openModal();
        }
      }
    });
  }

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.id = "cloudModal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "clT");
  modal.innerHTML = `<div class="box wide" id="cloudBox"></div>`;
  document.body.appendChild(modal);
  const box = modal.querySelector("#cloudBox");

  const fmtDate = (ms) => { try { return new Date(ms).toLocaleString(loc(), { dateStyle: "short", timeStyle: "short" }); } catch (_) { return ""; } };
  const fmtTime = (ms) => { try { return new Date(ms).toLocaleTimeString(loc(), { hour: "2-digit", minute: "2-digit" }); } catch (_) { return ""; } };
  const cleanName = (n) => String(n || "").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  const defaultName = () => cleanName(`${curFormName()} ${new Date().toLocaleDateString(loc()).replace(/\//g, "-")}`);
  const dirty = () => C.lastSnap !== null && snap() !== C.lastSnap;
  const activeOrg = () => C.orgs.find((o) => o.id === C.activeOrgId) || null;

  function setActiveOrg(orgId) {
    C.activeOrgId = orgId || null;
    C.showMembers = false;
    C.members = [];
    ls.set("org", C.activeOrgId);
  }
  function setLink(l) {
    C.link = l;
    C.idleLink = null;
    ls.set("link", l ? JSON.stringify(l) : null);
  }
  function setStatus(kind, key, arg) {
    C.status = kind;
    C.statusKey = key || "";
    C.statusArg = arg || null;
    const dot = document.getElementById("clDot");
    if (dot) dot.className = "dr-dot" + (kind && kind !== "off" ? " " + kind : "");
    btn.title = t("cl.title") + (key ? ": " + t(key, arg) : "");
  }
  function setMsg(kind, key, arg) {
    C.msgKind = kind;
    C.msg = key ? { key, arg } : "";
  }

  /* ---------- Telemetry ---------- */
  function track(eventType, meta) {
    try {
      const payload = JSON.stringify({
        eventType,
        orgId: C.activeOrgId || null,
        lang: typeof LANG !== "undefined" ? LANG : "",
        meta: meta || {},
      });
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/events", blob);
      } else {
        fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
      }
    } catch (_) {}
  }

  /* ---------- API helper ---------- */
  async function api(path, opt) {
    const r = await fetch(path, Object.assign({ credentials: "same-origin" }, opt || {}));
    if (r.status === 401) {
      C.user = null;
      throw { code: "auth" };
    }
    if (r.status === 409) {
      const j = await r.json().catch(() => ({}));
      throw { code: "conflict", remoteUpdatedAt: j.remoteUpdatedAt };
    }
    if (r.status === 404) throw { code: "notfound" };
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw { code: j.error || "http", status: r.status };
    }
    if (r.status === 204) return null;
    return r.json();
  }

  async function refreshAuth() {
    try {
      const me = await fetch("/auth/me", { credentials: "same-origin" }).then((r) => r.json());
      C.user = me.authenticated ? me.user : null;
      C.orgs = Array.isArray(me.organizations) ? me.organizations : [];
      C.googleAuthEnabled = Boolean(me.googleAuthEnabled);
      C.devAuthEnabled = Boolean(me.devAuthEnabled);
      if (C.activeOrgId && !C.orgs.some((o) => o.id === C.activeOrgId)) {
        setActiveOrg(null);
      }
      if (C.user) {
        ss.set("guest", null);
        setStatus(C.link ? "ok" : "idle", C.link ? "cl.st.linked" : "");
      } else {
        setStatus("off", "");
      }
    } catch (_) {
      C.user = null;
      C.orgs = [];
    }
    C.authLoaded = true;
    renderGate();
    render();
  }

  async function refreshList() {
    const q = C.activeOrgId ? `?orgId=${encodeURIComponent(C.activeOrgId)}` : "";
    const res = await api("/api/projects" + q);
    C.projects = res.projects || [];
    render();
  }

  async function loadMembers() {
    if (!C.activeOrgId) return;
    const res = await api(`/api/orgs/${encodeURIComponent(C.activeOrgId)}/members`);
    C.members = res.members || [];
    C.canManageMembers = Boolean(res.canManage);
    render();
  }

  const projectPayload = () => Object.assign(JSON.parse(snap()), { lib: libData() });

  async function saveProject(opts) {
    opts = opts || {};
    const name = cleanName(opts.name || (C.link && C.link.name) || defaultName()) || defaultName();
    const s = snap();
    const data = projectPayload();
    let res = null;

    // Only update in place if linked project belongs to the active workspace
    const sameWs = C.link && (C.link.orgId || null) === (C.activeOrgId || null);
    if (C.link && sameWs && !opts.asNew) {
      try {
        res = await api(`/api/projects/${encodeURIComponent(C.link.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            data,
            expectedUpdatedAt: C.link.updatedAt,
            force: Boolean(opts.force),
          }),
        });
      } catch (e) {
        if (e.code === "notfound") {
          setLink(null);
        } else if (e.code === "conflict") {
          C.conflict = { remote: e.remoteUpdatedAt };
          throw e;
        } else {
          throw e;
        }
      }
    }

    if (!res) {
      res = await api("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, data, orgId: C.activeOrgId || undefined }),
      });
    }

    setLink({ id: res.id, orgId: res.orgId || null, name: res.name, updatedAt: res.updatedAt, at: Date.now() });
    C.lastSnap = s;
    C.conflict = null;
    setStatus("ok", "cl.st.saved", { time: fmtTime(Date.now()) });
  }

  async function openProject(id) {
    const res = await api(`/api/projects/${encodeURIComponent(id)}`);
    const o = res.data;
    if (!validProject(o)) throw { code: "invalid" };
    if (o.lib) { mergeLib(o.lib, true); saveLib(); }
    delete o.lib;
    C.opening = true;
    try {
      restore(JSON.stringify(o));
      ui.sel.clear();
      commit();
      fit();
    } finally {
      C.opening = false;
    }
    setLink({ id: res.id, orgId: res.orgId || null, name: res.name, updatedAt: res.updatedAt, at: Date.now() });
    C.lastSnap = snap();
    C.conflict = null;
    setStatus("ok", "cl.st.opened");
  }

  async function deleteProject(id) {
    await api(`/api/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (C.link && C.link.id === id) {
      setLink(null);
      C.lastSnap = null;
      setStatus("idle", "");
    }
  }

  async function savePresets() {
    await api("/api/presets", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lib: libData() }),
    });
  }

  async function loadPresets() {
    let res;
    try {
      res = await api("/api/presets");
    } catch (e) {
      if (e.code === "notfound") throw { code: "nopreset" };
      throw e;
    }
    if (!res || !res.lib) throw { code: "invalid" };
    mergeLib(res.lib, true);
    saveLib();
    renderAll();
  }

  function handleErr(e) {
    const code = e && e.code;
    const map = {
      auth: "cl.err.auth",
      conflict: "cl.err.conflict",
      nopreset: "cl.err.nopreset",
      invalid: "cl.err.invalid",
      invalid_email: "cl.err.invalid",
      last_admin: "cl.err.lastAdmin",
    };
    setMsg(code === "conflict" || code === "nopreset" || code === "auth" || code === "last_admin" ? "warn" : "err", map[code] || "cl.err.generic");
    if (code === "conflict") setStatus("warn", "cl.st.conflict");
    else if (code === "auth") setStatus("off", "");
    else if (!map[code]) setStatus("err", "cl.st.error");
    render();
  }

  async function run(busyKey, fn, okKey) {
    if (C.busy) return;
    C.busy = busyKey;
    setMsg("", "");
    render();
    try {
      await fn();
      C.busy = "";
      if (okKey) {
        setMsg("ok", okKey);
        toast(t(okKey));
      }
    } catch (e) {
      C.busy = "";
      handleErr(e);
    }
    render();
  }

  /* ---------- Auto-save ---------- */
  function scheduleAuto(ms) {
    if (!C.user || !C.link || !C.auto || C.opening || C.conflict) return;
    clearTimeout(C.timer);
    C.timer = setTimeout(autoSave, ms == null ? 2500 : ms);
  }

  async function autoSave() {
    if (!C.user || !C.link || !C.auto || C.conflict || !dirty()) return;
    if (C.busy) { scheduleAuto(1500); return; }
    setStatus("saving", "cl.st.saving");
    try {
      await saveProject({});
    } catch (e) {
      handleErr(e);
    }
    render();
  }

  /* ---------- UI Render ---------- */
  function render() {
    renderTopChrome();
    const lbl = document.getElementById("clBtnLabel");
    if (lbl) lbl.textContent = C.user ? (C.user.name.split(" ")[0] || t("cl.btn")) : t("cl.btn");
    btn.title = t("cl.title") + (C.statusKey ? ": " + t(C.statusKey, C.statusArg) : "");
    if (!modal.classList.contains("on")) return;

    const st = box.scrollTop;
    let h = `<h2 id="clT">${esc(t("cl.title"))}</h2>`;

    if (!C.user) {
      h += `<p class="hint">${esc(t("cl.intro"))}</p>`;
      if (C.googleAuthEnabled) {
        h += `<div class="btnrow" style="justify-content:flex-start"><a class="gbtn" href="/auth/google">${G_LOGO}${esc(t("cl.login"))}</a></div>`;
      } else {
        h += `<div class="dr-msg warn">${esc(t("cl.notConfigured"))}</div>`;
      }
      if (C.devAuthEnabled) {
        h += `<div class="btnrow" style="justify-content:flex-start;margin-top:10px"><button class="btn" data-c="devlogin">${esc(t("cl.devLogin"))}</button></div>`;
      }
    } else {
      const u = C.user, L = C.link, org = activeOrg();
      const wsName = org ? org.name : t("cl.personal");
      const canManageOrg = Boolean(org && (org.role === "admin" || u.isAdmin));

      h += `<div class="dr-acc">
        ${u.picture ? `<img class="cl-ava" src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">` : ""}
        <span>${esc(t("cl.signedIn", { who: u.email || u.name }))}</span>
        ${u.isAdmin ? `<a class="cl-admin-link" href="/admin">${esc(t("cl.admin"))}</a>` : ""}
        <button class="linkbtn" data-c="logout">${esc(t("cl.logout"))}</button>
      </div>`;

      // Workspace switcher (Personal + Organizations)
      if (C.orgs.length) {
        h += `<div class="dr-sec"><h3>${esc(t("cl.workspace"))}${canManageOrg ? `<button class="linkbtn" data-c="togglemembers">${esc(t(C.showMembers ? "cl.hideMembers" : "cl.manageMembers"))}</button>` : ""}</h3>
          <div class="cl-ws-bar">
            <button class="cl-ws${!C.activeOrgId ? " on" : ""}" data-c="ws" data-id="">${esc(t("cl.personal"))}</button>
            ${C.orgs.map((o) => `<button class="cl-ws${C.activeOrgId === o.id ? " on" : ""}" data-c="ws" data-id="${esc(o.id)}">${esc(o.name)}${o.role === "admin" ? `<span class="tag">${esc(t("cl.orgBadge"))}</span>` : ""}</button>`).join("")}
          </div>`;

        if (C.showMembers && org) {
          h += `<div class="cl-mem-panel">
            <strong>${esc(t("cl.membersTitle"))} (${C.members.length})</strong>
            ${C.canManageMembers ? `<div class="cl-mem-form">
              <input class="inp" id="clMemEmail" type="email" placeholder="${esc(t("cl.memberEmail"))}">
              <select id="clMemRole"><option value="member">${esc(t("cl.roleMember"))}</option><option value="admin">${esc(t("cl.roleAdmin"))}</option></select>
              <button class="btn primary" data-c="addmem">${esc(t("cl.addMember"))}</button>
            </div>` : ""}
            <div class="dr-list">${C.members.map((m) => `<div class="dr-row">
              <div class="nm"><b>${esc(m.email)}</b><small>${esc(m.role === "admin" ? t("cl.roleAdmin") : t("cl.roleMember"))} · ${esc(m.joined ? t("cl.joined") : t("cl.pending"))}</small></div>
              ${C.canManageMembers ? `
                <button class="btn" data-c="memrole" data-email="${esc(m.email)}" data-next="${m.role === "admin" ? "member" : "admin"}">${esc(t(m.role === "admin" ? "cl.makeMember" : "cl.makeAdmin"))}</button>
                <button class="btn danger" data-c="memdel" data-email="${esc(m.email)}">${esc(t("cl.remove"))}</button>` : ""}
            </div>`).join("")}</div>
          </div>`;
        }
        h += `</div>`;
      }

      h += `<div class="dr-sec"><h3>${esc(t("cl.current"))}</h3>`;
      if (C.conflict) {
        h += `<div class="dr-msg warn" style="margin:0 0 10px">${esc(t("cl.conflict", { name: L ? L.name : "", date: fmtDate(C.conflict.remote) }))}
          <div class="btnrow"><button class="btn" data-c="force">${esc(t("cl.force"))}</button><button class="btn" data-c="openlinked">${esc(t("cl.openRemote"))}</button></div></div>`;
      }
      if (L) h += `<p class="hint">${esc(t("cl.linked", { name: L.name }))} ${L.at ? esc(t("cl.savedAt", { time: fmtTime(L.at) })) : ""} ${esc(t(dirty() ? "cl.dirty" : "cl.clean"))}</p>`;
      else h += `<p class="hint">${esc(t("cl.notYet"))}</p>`;

      h += `<label class="mini">${esc(t("cl.fileName"))}<input class="inp" id="clName" value="${esc(L ? L.name : defaultName())}" maxlength="100"></label>
        <div class="btnrow">
          <button class="btn primary" data-c="save">${esc(t("cl.save"))}</button>
          ${L ? `<button class="btn" data-c="saveas">${esc(t("cl.saveAs"))}</button><button class="btn" data-c="unlink">${esc(t("cl.unlink"))}</button>` : ""}
        </div>`;
      if (L) h += `<label class="toggle" style="margin-top:8px"><input type="checkbox" data-c="auto" ${C.auto ? "checked" : ""}> ${esc(t("cl.auto"))}</label>`;

      h += `</div><div class="dr-sec"><h3>${esc(t("cl.list", { ws: wsName }))}<button class="linkbtn" data-c="refresh">${esc(t("cl.refresh"))}</button></h3>`;
      if (C.projects === null) h += `<p class="hint">${esc(t("cl.loading"))}</p>`;
      else if (!C.projects.length) h += `<p class="hint">${esc(t("cl.empty"))}</p>`;
      else {
        h += `<div class="dr-list">${C.projects.map((p) => {
          const cur = L && L.id === p.id;
          const conf = C.confirmDel === p.id;
          const by = org && p.updatedByEmail ? t("cl.by", { email: p.updatedByEmail }) : "";
          return `<div class="dr-row${cur ? " cur" : ""}">
            <div class="nm"><b title="${esc(p.name)}">${esc(p.name)}</b><small>${esc(t(cur ? "cl.rowMetaCur" : "cl.rowMeta", { n: p.musicianCount || 0, date: fmtDate(p.updatedAt), by }))}</small></div>
            <button class="btn" data-c="open" data-id="${esc(p.id)}">${esc(t("cl.open"))}</button>
            <button class="btn danger" data-c="del" data-id="${esc(p.id)}">${esc(t(conf ? "cl.confirm" : "cl.del"))}</button>
          </div>`;
        }).join("")}</div>`;
      }

      h += `</div><div class="dr-sec"><h3>${esc(t("cl.presets"))}</h3><p class="hint">${esc(t("cl.presetsHint"))}</p>
        <div class="btnrow"><button class="btn" data-c="psave">${esc(t("cl.psave"))}</button><button class="btn" data-c="pload">${esc(t("cl.pload"))}</button></div></div>`;
      if (C.busy) h += `<p class="hint" style="margin-top:10px">${esc(t(C.busy))}</p>`;
    }

    if (C.msg) h += `<div class="dr-msg ${C.msgKind}">${esc(t(C.msg.key, C.msg.arg))}</div>`;
    h += `<div class="btnrow" style="margin-top:16px"><button class="btn" data-c="close">${esc(t("btn.close"))}</button></div>`;
    box.innerHTML = h;
    box.scrollTop = st;
  }

  function openModal() {
    modal.classList.add("on");
    setMsg("", "");
    C.confirmDel = null;
    render();
    refreshAuth().then(() => {
      if (C.user) refreshList().catch(handleErr);
    });
  }
  function closeModal() { modal.classList.remove("on"); }

  btn.addEventListener("click", openModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  modal.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); e.stopPropagation(); });

  box.addEventListener("change", (e) => {
    const tg = e.target;
    if (tg.dataset.c === "auto") {
      C.auto = tg.checked;
      ls.set("auto", tg.checked ? "1" : "0");
      if (C.auto) scheduleAuto(300);
    }
  });

  box.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-c]");
    if (!b || b.tagName === "INPUT" || b.tagName === "SELECT") return;
    const act = b.dataset.c, id = b.dataset.id;
    if (act !== "del") C.confirmDel = null;
    const nameInput = () => cleanName((document.getElementById("clName") || {}).value || "");

    switch (act) {
      case "close": closeModal(); break;
      case "devlogin": {
        const email = prompt("Email locale (es. admin@localhost):", "admin@localhost");
        if (!email) break;
        await fetch("/auth/dev-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, name: email.split("@")[0] }),
        });
        await refreshAuth();
        if (C.user) refreshList().catch(handleErr);
        break;
      }
      case "logout":
        await fetch("/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
        C.user = null;
        C.orgs = [];
        C.projects = null;
        setActiveOrg(null);
        setStatus("off", "");
        setMsg("ok", "cl.ok.logout");
        render();
        break;
      case "ws":
        setActiveOrg(id || null);
        C.projects = null;
        render();
        refreshList().catch(handleErr);
        break;
      case "togglemembers":
        C.showMembers = !C.showMembers;
        render();
        if (C.showMembers) loadMembers().catch(handleErr);
        break;
      case "addmem": {
        const email = String((document.getElementById("clMemEmail") || {}).value || "").trim();
        const role = (document.getElementById("clMemRole") || {}).value || "member";
        if (!email || !C.activeOrgId) break;
        run("cl.busy.refresh", () =>
          api(`/api/orgs/${encodeURIComponent(C.activeOrgId)}/members`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, role }),
          }).then(loadMembers),
          "cl.ok.memberAdded"
        );
        break;
      }
      case "memrole":
        if (!C.activeOrgId) break;
        run("cl.busy.refresh", () =>
          api(`/api/orgs/${encodeURIComponent(C.activeOrgId)}/members/${encodeURIComponent(b.dataset.email)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role: b.dataset.next }),
          }).then(loadMembers),
          "cl.ok.memberUpdated"
        );
        break;
      case "memdel":
        if (!C.activeOrgId) break;
        run("cl.busy.refresh", () =>
          api(`/api/orgs/${encodeURIComponent(C.activeOrgId)}/members/${encodeURIComponent(b.dataset.email)}`, {
            method: "DELETE",
          }).then(loadMembers),
          "cl.ok.memberRemoved"
        );
        break;
      case "save":
        run("cl.busy.save", () => saveProject({ name: nameInput() }).then(refreshList), "cl.ok.saved");
        break;
      case "saveas": {
        const nm = nameInput();
        const name = C.link && nm === C.link.name ? nm + t("cl.copySuffix") : nm;
        run("cl.busy.save", () => saveProject({ name, asNew: true }).then(refreshList), "cl.ok.savedNew");
        break;
      }
      case "force":
        run("cl.busy.save", () => saveProject({ name: nameInput(), force: true }).then(refreshList), "cl.ok.forced");
        break;
      case "openlinked":
        if (C.link) run("cl.busy.open", () => openProject(C.link.id).then(refreshList), "cl.ok.openedRemote");
        break;
      case "unlink":
        setLink(null);
        C.lastSnap = null;
        C.conflict = null;
        setStatus("idle", "");
        setMsg("ok", "cl.ok.unlinked");
        render();
        break;
      case "refresh":
        run("cl.busy.refresh", refreshList);
        break;
      case "open":
        if (C.link && dirty() && C.link.id !== id && !b.dataset.sure) {
          setMsg("warn", "cl.unsavedOpen");
          render();
          const nb = box.querySelector(`[data-c="open"][data-id="${CSS.escape(id)}"]`);
          if (nb) nb.dataset.sure = "1";
          break;
        }
        run("cl.busy.open", () => openProject(id).then(refreshList), "cl.ok.opened");
        break;
      case "del":
        if (C.confirmDel !== id) { C.confirmDel = id; render(); break; }
        C.confirmDel = null;
        run("cl.busy.delete", () => deleteProject(id).then(refreshList), "cl.ok.deleted");
        break;
      case "psave":
        run("cl.busy.psave", savePresets, "cl.ok.psaved");
        break;
      case "pload":
        run("cl.busy.pload", loadPresets, "cl.ok.ploaded");
        break;
    }
  });

  /* ---------- Hooks into Podium ---------- */
  const baseCommit = window.commit;
  if (typeof baseCommit === "function") {
    window.commit = function () {
      if (C.idleLink) { C.idleLink = null; setLink(null); }
      const r = baseCommit.apply(this, arguments);
      scheduleAuto();
      return r;
    };
  }

  const baseExportPDF = window.exportPDF;
  if (typeof baseExportPDF === "function") {
    window.exportPDF = function () {
      track("export_pdf", {
        formationId: state && state.formationId ? state.formationId : "",
        musicianCount: state && Array.isArray(state.musicians) ? state.musicians.length : 0,
      });
      return baseExportPDF.apply(this, arguments);
    };
  }

  let lastLang = typeof LANG !== "undefined" ? LANG : "";
  if (typeof langHooks !== "undefined") {
    langHooks.push(() => {
      renderGate();
      render();
      if (typeof LANG !== "undefined" && LANG !== lastLang) {
        track("lang_change", { fromLang: lastLang, lang: LANG });
        lastLang = LANG;
      }
    });
  }

  if (C.link && !state.musicians.length) {
    C.idleLink = C.link;
    C.link = null;
  }
  if (typeof resumeHooks !== "undefined") {
    resumeHooks.push(() => {
      if (!C.idleLink) return;
      C.link = C.idleLink;
      C.idleLink = null;
      C.lastSnap = snap();
      if (C.user) setStatus("ok", "cl.st.linked");
      render();
    });
  }
  if (C.link) C.lastSnap = snap();

  // Handle query params (?login=1 forces login screen; ?authError=... shows toast)
  try {
    const params = new URLSearchParams(location.search);
    let changed = false;
    if (params.has("login")) {
      ss.set("guest", null);
      params.delete("login");
      changed = true;
    }
    if (params.has("authError")) {
      toast(t("cl.err.oauth"));
      params.delete("authError");
      changed = true;
    }
    if (changed) {
      const clean = location.pathname + (params.toString() ? "?" + params.toString() : "") + location.hash;
      history.replaceState(null, "", clean);
    }
  } catch (_) {}

  refreshAuth();
  track("page_view", {});
})();
