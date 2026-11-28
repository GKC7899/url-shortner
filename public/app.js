const $ = (id) => document.getElementById(id);
let mode = "login";
let token = localStorage.getItem("token");
let username = localStorage.getItem("username");

function say(text, type = "") { $("msg").textContent = text; $("msg").className = type; }

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { logout(); throw new Error("Session expired, please log in again"); }
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function render() {
  const loggedIn = !!token;
  $("auth").hidden = loggedIn;
  $("dashboard").hidden = !loggedIn;
  $("userbox").hidden = !loggedIn;
  $("whoami").textContent = username ? "Hi, " + username : "";
  if (loggedIn) loadLinks();
}

function logout() {
  token = username = null;
  localStorage.removeItem("token"); localStorage.removeItem("username");
  $("analytics").hidden = true;
  render();
}

function setMode(m) {
  mode = m;
  $("tab-login").classList.toggle("active", m === "login");
  $("tab-register").classList.toggle("active", m === "register");
  $("auth-submit").textContent = m === "login" ? "Log in" : "Create account";
  $("password").autocomplete = m === "login" ? "current-password" : "new-password";
  say("");
}

$("tab-login").onclick = () => setMode("login");
$("tab-register").onclick = () => setMode("register");
$("logout").onclick = logout;

$("auth-form").onsubmit = async (e) => {
  e.preventDefault();
  const body = JSON.stringify({ username: $("username").value.trim(), password: $("password").value });
  try {
    if (mode === "register") {
      await api("/register", { method: "POST", body });
      say("Account created. You can log in now.", "ok");
      setMode("login");
      return;
    }
    const data = await api("/login", { method: "POST", body });
    token = data.token; username = data.username;
    localStorage.setItem("token", token); localStorage.setItem("username", username);
    $("password").value = "";
    say("");
    render();
  } catch (err) { say(err.message, "error"); }
};

$("create-form").onsubmit = async (e) => {
  e.preventDefault();
  try {
    const r = await api("/url", {
      method: "POST",
      body: JSON.stringify({ longurl: $("longurl").value, slug: $("slug").value.trim() }),
    });
    say(`Created ${location.origin}/${r.slug}`, "ok");
    $("create-form").reset();
    loadLinks();
  } catch (err) { say(err.message, "error"); }
};

function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  kids.forEach((k) => n.append(k));
  return n;
}

async function loadLinks() {
  try {
    const links = await api("/url");
    const tbody = $("links");
    tbody.replaceChildren();
    $("empty").hidden = links.length > 0;
    for (const l of links) {
      const short = `${location.origin}/${l.slug}`;
      const actions = el("td");
      const copy = el("button", { className: "ghost small", textContent: "Copy" });
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(short); say("Copied " + short, "ok"); }
        catch { say(short); }
      };
      const stats = el("button", { className: "ghost small", textContent: "Stats" });
      stats.onclick = () => showAnalytics(l.slug);
      const del = el("button", { className: "danger small", textContent: "Delete" });
      del.onclick = async () => {
        if (!confirm(`Delete /${l.slug}?`)) return;
        try { await api("/url/" + encodeURIComponent(l.slug), { method: "DELETE" }); $("analytics").hidden = true; loadLinks(); }
        catch (err) { say(err.message, "error"); }
      };
      actions.append(copy, stats, del);
      tbody.append(el("tr", {},
        el("td", {}, el("a", { href: short, target: "_blank", rel: "noopener", textContent: "/" + l.slug })),
        el("td", { className: "dest", title: l.longurl, textContent: l.longurl }),
        el("td", { textContent: l.clicks }),
        actions));
    }
  } catch (err) { say(err.message, "error"); }
}

async function showAnalytics(slug) {
  try {
    const a = await api(`/url/${encodeURIComponent(slug)}/analytics`);
    $("a-slug").textContent = "/" + a.slug;
    $("a-clicks").textContent = a.clicks;
    const fill = (id, obj) => {
      const ul = $(id); ul.replaceChildren();
      const entries = Object.entries(obj);
      if (!entries.length) ul.append(el("li", { textContent: "No data yet", className: "muted" }));
      entries.sort().forEach(([k, v]) => ul.append(el("li", { textContent: `${k}: ${v}` })));
    };
    fill("a-device", a.byDevice); fill("a-day", a.byDay);
    const recent = $("a-recent"); recent.replaceChildren();
    if (!a.recent.length) recent.append(el("li", { textContent: "No clicks yet" }));
    a.recent.forEach((r) => recent.append(el("li", {
      textContent: `${new Date(r.timestamp).toLocaleString()} - ${r.deviceType}${r.referrer ? " - from " + r.referrer : ""}`,
    })));
    $("analytics").hidden = false;
    $("analytics").scrollIntoView({ behavior: "smooth" });
  } catch (err) { say(err.message, "error"); }
}

render();
