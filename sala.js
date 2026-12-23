// Chat, canal de voz y jugadas. Los navegadores se conectan entre ellos, sin servidor propio.
const LIB = "https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm";
const SKEY = "dota-sala-2", HKEY = "dota-chat", OPEN = "escuadra-abierta";
const EMOJIS = "😂 🤣 😎 😭 😡 🤡 💀 👀 🔥 💯 👑 🏆 🎯 ⚔️ 🛡️ 🐔 🐐 🤦 🙏 👏 👍 👎 💪 🍺 🎮 😴 🥶 🥵 🤬 🫡 🚑 ⚰️".split(" ");
let sala = null, salaUser = "", chat = [], people = {}, voice = null, muted = false, sent = new Set(), audios = {}, slugs = {}, unread = 0;
VIEWS.jug = "Jugadas";
VIEWS.chat = "Chat y voz";

document.head.insertAdjacentHTML("beforeend", `<style>
#sala{display:none;padding:0 16px 40px;max-width:860px;margin:auto}
body[data-view=chat] #sala{display:block}
body[data-view=chat] main{padding-bottom:0}
.wa{display:flex;flex-direction:column;height:min(76vh,620px);border:1px solid var(--line);border-radius:18px;overflow:hidden;background:#3d2247}
.wa header{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#331a3c}
.wa header>div{flex:1;min-width:0}.wa header b{display:block;line-height:1.2}
#who{display:block;font-size:16px;color:#dccbe3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.av{width:40px;height:40px;border-radius:50%;background:var(--gold);display:grid;place-items:center;font-size:20px;flex:none}
.ic{width:44px;min-height:44px;padding:0;border:0;border-radius:50%;background:none;font-size:20px;flex:none}
.ic:hover{background:#6e4a7b}
#vox{background:#23504e;padding:8px 12px;font-size:14px;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
#vox span{flex:1;min-width:120px}#vox button{min-height:36px;padding:6px 12px;font-size:14px}
#log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}
.b{max-width:82%;align-self:flex-start;background:#5d3a69;border-radius:10px 10px 10px 2px;padding:6px 10px 5px;line-height:1.35;margin-top:4px}
.b.me{align-self:flex-end;background:var(--paper);color:var(--ink);border-radius:10px 10px 2px 10px}
.b b{display:block;font-size:17px}.b a{color:#ffd98a}.b.me a{color:#6b2378}.b.me time{color:#6a5175}
.b time{float:right;font-size:13px;color:#dccbe3;margin:7px 0 0 10px}
.b .huge{font-size:36px;line-height:1.2}
.b img{width:100%;max-width:220px;height:auto;margin-top:6px;border-radius:6px;display:block}
.day{align-self:center;background:#5d3a69;color:#dccbe3;font-size:14px;border-radius:8px;padding:4px 10px;margin:8px 0}
.send{display:flex;align-items:center;gap:6px;background:#5d3a69;border:0;border-radius:0;padding:8px;margin:0}
.send input{flex:1;min-width:0;width:auto;margin:0;border:0;border-radius:22px;background:var(--paper);padding:10px 16px}
.go{background:var(--gold);color:var(--ink)}.go:hover{background:#ffcb63}
#emo{display:grid;grid-template-columns:repeat(8,1fr);background:#5d3a69;padding:6px 8px 0}
#emo button{padding:0;font-size:22px;border:0;background:none;min-height:40px}
#enter{background:#5d3a69;border:0;border-radius:0;margin:0;padding:12px}
#enter .bar{margin:0 0 8px}#enter .bar button{border-radius:20px}
#smsg{margin:8px 0 0;font-size:14px}
.play{display:grid;grid-template-columns:40px 1fr auto;gap:12px;align-items:center;border-top:1px solid var(--line);padding:10px 0}
.play img{width:36px;height:36px;border-radius:4px}
.play p{margin:0}
@media(min-width:1240px){
body{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:0 28px;max-width:1480px;margin:auto;padding:0 16px}
.top{grid-column:1/-1}main{width:100%;max-width:none}
#col{padding:20px 16px 28px 0;min-width:0}
#sala,body[data-view=chat] #sala{display:block;padding:0 0 28px;max-width:none}
[data-v=chat]{display:none}
}
@media(max-width:1239px){#right{display:none}}
</style>`);
{
  const col = document.createElement("div"), right = $("right");
  col.id = "col";
  right.replaceWith(col);
  col.innerHTML = '<section id="sala" aria-label="Chat y voz"></section>';
  col.append(right);
}

const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let cfg = readJson(SKEY, {name: "", key: ""});
if (location.hash.startsWith("#sala=")) {
  try { cfg.key = decodeURIComponent(location.hash.slice(6)).slice(0, 40); } catch (e) {}
  history.replaceState(null, "", location.pathname);
}

function cleanMsg(m) {
  if (!m || typeof m.id !== "string" || typeof m.t !== "string" || typeof m.n !== "string" || !Number.isFinite(m.at)) return null;
  const t = m.t.trim().slice(0, 500);
  return t && m.id.length < 60 && m.at < Date.now() + 3e5 ? {id: m.id, n: m.n.slice(0, 20), t, at: m.at, ...(Number.isInteger(m.p) && typeof m.s === "string" ? {p: m.p, s: m.s.slice(0, 120)} : {})} : null;
}
function addMsgs(list) {
  const have = new Set(chat.map(m => m.id)), fresh = (Array.isArray(list) ? list.slice(-200) : []).map(cleanMsg).filter(m => m && !have.has(m.id));
  if (!fresh.length) return 0;
  chat = [...chat, ...fresh].sort((a, b) => a.at - b.at).slice(-200);
  keep(HKEY, {key: cfg.key, chat});
  drawLog();
  return fresh.length;
}
const ytId = t => (t.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|live\/))([\w-]{11})/) || [])[1];
const isClip = t => /https?:\/\/\S*(youtu\.be|youtube\.com|streamable\.com|medal\.tv|clips\.twitch\.tv|twitch\.tv\/\S+\/clip|tiktok\.com)/i.test(t);
const linked = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u.length > 40 ? u.slice(0, 38) + "…" : u}</a>`);
const thumb = t => { const y = ytId(t); return y ? `<br><a href="https://youtu.be/${y}" target="_blank" rel="noopener"><img loading="lazy" src="https://i.ytimg.com/vi/${y}/mqdefault.jpg" width="320" height="180" alt="Ver clip"></a>` : ""; };
const onlyEmoji = t => /^(\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D|\s){1,14}$/u.test(t);

const hue = n => ["#ffb74d", "#7ec8ff", "#f48fb1", "#b39ddb", "#a5d66f", "#4dd0c4"][[...n].reduce((a, c) => a + c.codePointAt(0), 0) % 6];
function drawSala() {
  $("sala").innerHTML = `<div class="wa"><header><span class="av" aria-hidden="true">🛡️</span><div><b class="num" style="font-size:28px">La taberna</b><span id="who" role="status"></span></div>
<button class="ic" data-von="1" aria-label="Entrar al canal de voz" title="Entrar al canal de voz">📞</button><button class="ic" data-inv="1" aria-label="Invitar" title="Invitar">🔗</button></header>
<div id="vox" hidden></div><div id="log" tabindex="0" aria-label="Mensajes"></div>
<div id="emo" hidden>${EMOJIS.map(x => `<button type="button" data-e="${x}">${x}</button>`).join("")}</div>
${cfg.name ? `<form class="send" id="say"><button type="button" class="ic" data-emo="1" aria-label="Emojis" aria-expanded="false">😀</button><input id="txt" maxlength="500" autocomplete="off" aria-label="Mensaje" placeholder="Escribe un mensaje"><button class="ic go" aria-label="Enviar">➤</button></form>` :
`<form id="enter"><p style="margin:0 0 8px">¿Quién eres?</p><div class="bar">${all().map(p => `<button type="button" data-iam="${esc(p[1])}">${esc(p[1])}</button>`).join("")}</div>
<div style="display:flex;gap:8px"><input id="sname" required maxlength="20" autocomplete="off" aria-label="Otro nombre" placeholder="Otro nombre" style="margin:0"><button>Entrar</button></div></form>`}</div>
<p id="smsg" role="status"></p>${cfg.name ? `<p class="dim">Escribes como ${esc(cfg.name)}. <button data-name="1" style="min-height:0;padding:0;border:0;background:none;color:var(--gold);font-size:16px">Cambiar</button></p><p><button data-play="1" aria-pressed="${playing}">Estoy jugando Dota 2</button></p>` : ""}`;
  drawLog(); drawPeople();
}
function drawLog() {
  const l = $("log");
  if (!l) return;
  const end = l.scrollHeight - l.scrollTop - l.clientHeight < 80 || !l.childElementCount;
  let day = "", last = "";
  l.innerHTML = chat.map(m => {
    const d = new Date(m.at), k = d.toDateString(), me = m.n === cfg.name;
    const sep = k === day ? "" : `<span class="day">${k === new Date().toDateString() ? "Hoy" : d.toLocaleDateString("es", {day: "numeric", month: "long"})}</span>`;
    const who = !me && (sep || last !== m.n) ? `<b style="color:${hue(m.n)}">${esc(m.n)}</b>` : "";
    day = k; last = m.n;
    return `${sep}<div class="b ${me ? "me" : ""}">${who}${onlyEmoji(m.t) ? `<span class="huge">${esc(m.t)}</span>` : linked(m.t)}${thumb(m.t)}<time>${d.toLocaleTimeString("es", {hour: "2-digit", minute: "2-digit"})}</time></div>`;
  }).join("") || '<span class="day">Todavía no hay mensajes. Escribe el primero.</span>';
  if (end) l.scrollTop = l.scrollHeight;
}
function drawPeople() {
  if (!$("who")) return;
  const o = Object.entries(people).filter(([id]) => id !== salaUser).map(x => x[1]);
  $("who").textContent = !cfg.name ? "Elige tu nombre para entrar" : !sala ? "Conectando…" : o.length ? "En línea: tú, " + o.map(p => p.name).join(", ") : "En línea: solo tú";
  const v = [...(voice ? ["tú" + (muted ? " (silenciado)" : "")] : []), ...o.filter(p => p.voice).map(p => p.name + (p.muted ? " (silenciado)" : ""))];
  $("vox").hidden = !v.length;
  $("vox").innerHTML = `<span>🎙️ En voz: ${esc(v.join(", "))}</span>${voice ? `<button data-mute="1" aria-pressed="${muted}">${muted ? "Activar micrófono" : "Silenciarme"}</button><button data-voff="1">Colgar</button>` : `<button data-von="1">Unirme</button>`}`;
}
const say = t => { if ($("smsg")) $("smsg").textContent = t; };

let act, hist, mine, est, playing = false;
let quien = p => p?.name ? String(p.name).slice(0, 20) : "", presence = () => ({name: cfg.name, voice: !!voice, muted, playing});
async function enter(name) {
  const key = cfg.key || OPEN;
  cfg = {name, key};
  keep(SKEY, cfg);
  const old = readJson(HKEY, {});
  chat = old.key === key && Array.isArray(old.chat) ? old.chat.map(cleanMsg).filter(Boolean) : [];
  drawSala(); if (data) draw();
  try {
    const lib = await import(LIB);
    const r = lib.joinRoom({appId: "killer1tato91-dota-ranking", password: key}, "escuadra");
    act = r.makeAction("msg"); hist = r.makeAction("hist"); est = r.makeAction("estado");
    mine = r.makeUserState("yo", {name: "", voice: false, muted: false});
    act.onMessage(m => { if (addMsgs([m]) && (document.hidden || (view !== "chat" && innerWidth < 1240))) document.title = `(${++unread}) La Escuadra`; });
    hist.onMessage(l => addMsgs(l));
    est.onMessage(o => { if (take(o)) sharedChanged(); });
    sendShared = o => { est.send(o).catch(() => {}); };
    r.onPeerStream((stream, {userId}) => {
      audios[userId]?.remove();
      const a = audios[userId] = document.createElement("audio");
      a.autoplay = true; a.srcObject = stream; a.muted = !voice;
      document.body.append(a);
      a.play().catch(() => {});
    });
    r.onUserJoin(({userId}) => { if (Object.keys(shared).length) est.send(shared, {target: userId}).catch(() => {}); if (chat.length) hist.send(chat.slice(-100), {target: userId}).catch(() => {}); });
    r.onUserLeave(({userId}) => { sent.delete(userId); audios[userId]?.remove(); delete audios[userId]; sync(); });
    mine.onChange(sync);
    sala = r;
    salaUser = (await r.getSelf()).userId;
    await mine.set(presence());
    say(""); sync();
  } catch (e) { sala = null; say("No hay conexión con el chat. Se vuelve a intentar en 20 segundos."); setTimeout(() => { if (!sala && cfg.name) enter(cfg.name); }, 20000); }
}
function sync() {
  if (!sala) return;
  people = {};
  for (const [id, p] of Object.entries(mine.getAll())) if (quien(p, id)) people[id] = {name: quien(p, id), voice: !!p.voice, muted: !!p.muted, playing: !!p.playing};
  for (const [id, p] of Object.entries(people)) {
    if (id === salaUser) continue;
    if (voice && p.voice && !sent.has(id)) { sent.add(id); sala.addStream(voice, {target: id}).catch(() => sent.delete(id)); }
    if (!p.voice) { if (voice && sent.has(id)) sala.removeStream(voice, {target: id}); sent.delete(id); audios[id]?.remove(); delete audios[id]; }
  }
  drawPeople(); showOnline();
}
let showOnline = () => {};
async function voiceOn() {
  if (voice) return;
  if (!sala) return say(cfg.name ? "Todavía se está conectando. Prueba en unos segundos." : "Primero elige tu nombre.");
  say("Pidiendo permiso para el micrófono…");
  try { voice = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}}); }
  catch (e) { voice = null; return say("El navegador no dio permiso para el micrófono. Actívalo en el candado de la barra de dirección."); }
  muted = false; say("");
  Object.values(audios).forEach(a => { a.muted = false; });
  await mine.set(presence());
  sync();
}
async function voiceOff() {
  if (!voice) return;
  const v = voice;
  voice = null; muted = false;
  sent.forEach(id => { try { sala.removeStream(v, {target: id}); } catch (e) {} });
  sent.clear();
  v.getTracks().forEach(t => t.stop());
  Object.values(audios).forEach(a => a.remove());
  audios = {};
  await mine.set(presence());
  sync();
}
document.addEventListener("submit", e => {
  if (e.target.id === "enter") { e.preventDefault(); enter($("sname").value.trim() || "Anónimo"); }
  if (e.target.id === "say") {
    e.preventDefault();
    const t = $("txt").value.trim();
    if (!t) return;
    const m = {id: crypto.randomUUID(), n: cfg.name, t, at: Date.now()};
    addMsgs([m]);
    if (sala) act.send(m).catch(() => {});
    $("txt").value = "";
    $("log").scrollTop = $("log").scrollHeight;
  }
});
document.addEventListener("click", async e => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.emo) { const x = $("emo"); x.hidden = !x.hidden; b.setAttribute("aria-expanded", !x.hidden); }
  if (d.e) { const t = $("txt"); t.value = (t.value + d.e).slice(0, 500); t.focus(); }
  if (d.von) voiceOn();
  if (d.voff) voiceOff();
  if (d.mute) { muted = !muted; voice.getAudioTracks().forEach(t => { t.enabled = !muted; }); await mine.set(presence()); drawPeople(); }
  if (d.play) { playing = !playing; b.setAttribute("aria-pressed", playing); if (sala) await mine.set(presence()); showOnline(); }
  if (d.iam) enter(d.iam);
  if (d.name) { await voiceOff(); const s = sala; sala = null; people = {}; playing = false; sendShared = () => {}; cfg.name = ""; keep(SKEY, cfg); drawSala(); sharedChanged(); if (s) await s.leave(); }
  if (d.inv) {
    const url = location.origin + location.pathname + (cfg.key && cfg.key !== OPEN ? "#sala=" + encodeURIComponent(cfg.key) : "");
    try { await navigator.clipboard.writeText(url); say("Enlace copiado. Mándalo a tu grupo."); }
    catch (x) { prompt("Copia este enlace:", url); }
  }
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) { unread = 0; document.title = "La Escuadra"; } });

// Mejores y peores partidas. Puntos: ayudan asesinatos, asistencias, daño y ganar; restan las muertes.
const points = m => m.kills * 3 + m.assists * 1.5 - m.deaths * 3 + (m.hero_damage || 0) / 2000 + (m.tower_damage || 0) / 1000 + (won(m) ? 10 : 0);
async function loadSlugs() {
  slugs = readJson("dota-iconos", {});
  if (Object.keys(slugs).length) return;
  try { (await get("heroes")).forEach(h => { slugs[h.id] = h.name.replace("npc_dota_hero_", ""); }); keep("dota-iconos", slugs); if (view === "jug") draw(); } catch (e) {}
}
function plays() {
  if (!Object.keys(slugs).length) loadSlugs();
  const all = data.players.map(stats).flatMap(p => p.m.map(m => ({p, m, s: points(m)}))).sort((a, b) => b.s - a.s);
  const row = ({p, m}) => `<div class="play">${slugs[m.hero_id] ? `<img loading="lazy" width="36" height="36" alt="" src="https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/icons/${esc(slugs[m.hero_id])}.png">` : "<span></span>"}
<p><b>${esc(p.name)}</b> con ${esc(heroName(m.hero_id))}<br><span class="dim">${won(m) ? "Victoria" : "Derrota"}, ${ago(m.start_time)}. </span><a class="dim" href="https://www.opendota.com/matches/${m.match_id}" target="_blank" rel="noopener">Ver partida</a></p><span class="num" style="font-size:22px">${kdaText(m)}</span></div>`;
  const clips = chat.filter(m => isClip(m.t)).slice(-10).reverse();
  return `<h2>Mejores partidas</h2>${all.slice(0, 5).map(row).join("") || "<p>Nadie tiene partidas visibles en este periodo.</p>"}
${all.length > 5 ? `<h2>Peores partidas</h2>${all.slice(5).slice(-5).reverse().map(row).join("")}` : ""}
<h2>Clips del grupo</h2>${clips.map(m => `<div class="n"><b>${esc(m.n)}</b><p>${linked(m.t)}${thumb(m.t)}</p></div>`).join("") || "<p>Pega en el chat un enlace de YouTube, Medal, Streamable, Twitch o TikTok y saldrá aquí.</p>"}`;
}
const drawNews = draw;
draw = function () {
  drawNews();
  document.body.dataset.view = view;
  if (view === "jug") $("view").innerHTML = plays();
  if (view === "chat") { unread = 0; document.title = "La Escuadra"; if ($("log")) $("log").scrollTop = $("log").scrollHeight; }
};
const old0 = readJson(HKEY, {});
if (old0.key && old0.key === (cfg.key || OPEN) && Array.isArray(old0.chat)) chat = old0.chat.map(cleanMsg).filter(Boolean);
drawSala();
if (cfg.name) enter(cfg.name);
if (data) draw();
