/* Shared server picker and local-time helpers for Aniimo Guides.
   The game runs each event on the server's own clock (daily reset at 4:00 server time).
   Event data stores one timestamp per server key: "1" UTC+8, "2" UTC+0, "3" UTC-4 ("4" mirrors "1"). */
(function () {
  const SERVERS = [
    { key: "3", label: "UTC-4", hint: "Americas" },
    { key: "2", label: "UTC+0", hint: "Europe" },
    { key: "1", label: "UTC+8", hint: "Asia" }
  ];
  const STORE = "ag-server";
  const listeners = [];

  function guess() {
    const offsetHours = -new Date().getTimezoneOffset() / 60;
    if (offsetHours >= 5) return "1";
    if (offsetHours >= -2) return "2";
    return "3";
  }
  let current;
  try { current = localStorage.getItem(STORE); } catch (e) { current = null; }
  if (!SERVERS.some(s => s.key === current)) current = guess();

  function pick(times) {
    if (times == null) return null;
    if (typeof times === "number") return times;
    return times[current] ?? times["1"] ?? Object.values(times)[0];
  }
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } })();
  const fmtDateTime = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const fmtDate = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  const fmtTime = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

  function apply(root) {
    root = root || document;
    const now = Date.now() / 1000;
    root.querySelectorAll("[data-end]").forEach(el => {
      const end = pick(JSON.parse(el.dataset.end));
      el.hidden = end != null && now > end;
    });
    root.querySelectorAll("[data-time]").forEach(el => {
      const ts = pick(JSON.parse(el.dataset.time));
      if (ts == null) return;
      const f = el.dataset.format === "date" ? fmtDate : el.dataset.format === "time" ? fmtTime : fmtDateTime;
      el.textContent = f.format(new Date(ts * 1000));
      el.title = new Date(ts * 1000).toString();
    });
    root.querySelectorAll("[data-tz-name]").forEach(el => { el.textContent = tz || "your local time"; });
    root.querySelectorAll("[data-server-picker]").forEach(renderPicker);
  }

  function renderPicker(el) {
    if (!el.dataset.ready) {
      el.dataset.ready = "1";
      el.classList.add("server-picker");
      el.innerHTML = '<label>Your server <select aria-label="Your game server"></select></label>';
      const sel = el.querySelector("select");
      SERVERS.forEach(s => {
        const o = document.createElement("option");
        o.value = s.key; o.textContent = s.label + " (" + s.hint + ")";
        sel.appendChild(o);
      });
      sel.addEventListener("change", () => AG.setServer(sel.value));
    }
    el.querySelector("select").value = current;
  }

  const AG = window.AG = {
    servers: SERVERS,
    server: () => current,
    setServer(key) {
      if (!SERVERS.some(s => s.key === key)) return;
      current = key;
      try { localStorage.setItem(STORE, key); } catch (e) { /* storage unavailable */ }
      apply();
      listeners.forEach(cb => cb(key));
    },
    onChange: cb => listeners.push(cb),
    pick,
    timeZone: tz,
    format: (ts, kind) => (kind === "date" ? fmtDate : kind === "time" ? fmtTime : fmtDateTime).format(new Date(ts * 1000)),
    apply
  };

  const style = document.createElement("style");
  style.textContent = "[hidden]{display:none!important}.server-picker label{display:inline-flex;gap:8px;align-items:center;font-size:14px;font-weight:600}" +
    ".server-picker select{font:inherit;font-size:14px;padding:5px 8px;border-radius:10px;border:1px solid rgba(127,127,127,.4);background:var(--surface,#fff);color:var(--ink,#222)}";
  document.head.appendChild(style);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => apply());
  else apply();
  setInterval(() => apply(), 60000);
})();
