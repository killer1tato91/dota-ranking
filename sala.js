// Chat, canal de voz y jugadas. Los navegadores se conectan entre ellos, sin servidor propio.
const LIB = "https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm";
const SKEY = "dota-sala", HKEY = "dota-chat";
const EMOJIS = "😂 🤣 😎 😭 😡 🤡 💀 👀 🔥 💯 👑 🏆 🎯 ⚔️ 🛡️ 🐔 🐐 🤦 🙏 👏 👍 👎 💪 🍺 🎮 😴 🥶 🥵 🤬 🫡 🚑 ⚰️".split(" ");
let sala = null, salaUser = "", chat = [], people = {}, voice = null, muted = false, sent = new Set(), audios = {}, slugs = {}, unread = 0;
VIEWS.jug = "Jugadas";
VIEWS.chat = "Chat y voz";

document.head.insertAdjacentHTML("beforeend", `<style>
#sala{display:none;padding:0 16px 40px;max-width:860px;margin:auto}
body[data-view=chat] #sala{display:block}
body[data-view=chat] main{padding-bottom:0}
#sala h2{margin-top:0}
#log{height:320px;overflow-y:auto;border:1px solid var(--line);border-radius:8px;padding:10px;margin-bottom:8px;overflow-wrap:anywhere}
#log p{margin:0 0 8px}#log .mine b{color:var(--gold)}#log a{color:var(--gold)}
#log .huge{font-size:34px;line-height:1.2}
#log img{width:100%;max-width:240px;height:auto;margin-top:6px}
.send{display:grid;grid-template-columns:44px 1fr auto;gap:6px;background:none;border:0;padding:0;margin:0 0 8px}
.send input{margin:0;min-width:0}.send button{padding:10px}
#emo{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;margin-bottom:8px}
#emo button{padding:0;font-size:22px;border:0;background:none}
#emo button:hover{background:var(--panel)}
#vox{border-top:1px solid var(--line);padding-top:12px;margin-top:4px}
#vox .bar{margin:8px 0}
.play{display:grid;grid-template-columns:40px 1fr auto;gap:12px;align-items:center;border-top:1px solid var(--line);padding:10px 0}
.play img{width:36px;height:36px;border-radius:4px}
.play p{margin:0}
@media(min-width:1240px){
#col{width:100%;max-width:330px;padding:28px 16px}
#sala,body[data-view=chat] #sala{display:block;padding:0 0 28px;max-width:none}
#right{padding:0;max-width:none}
[data-v=chat]{display:none}
}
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
  return t && m.id.length < 60 && m.at < Date.now() + 3e5 ? {id: m.id, n: m.n.slice(0, 20), t, at: m.at} : null;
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

function drawSala() {
  $("sala").innerHTML = !sala ? `<h2>Chat y voz</h2><form id="enter"><label>Tu nombre<input id="sname" required maxlength="20" value="${esc(cfg.name)}"></label>
<label>Clave del grupo<input id="skey" required minlength="4" maxlength="40" value="${esc(cfg.key)}" autocomplete="off"></label><button>Entrar</button>
<p class="dim" style="margin:12px 0 0">Todos deben escribir la misma clave. Invéntenla entre ustedes.</p></form><p id="smsg" role="status"></p>` :
`<h2>Chat</h2><p class="dim" id="who" role="status"></p><div id="log" tabindex="0" aria-label="Mensajes"></div>
<form class="send" id="say"><button type="button" data-emo="1" aria-label="Emojis" aria-expanded="false">😀</button><input id="txt" maxlength="500" autocomplete="off" aria-label="Mensaje" placeholder="Mensaje o enlace de un clip"><button>Enviar</button></form>
<div id="emo" hidden>${EMOJIS.map(x => `<button type="button" data-e="${x}">${x}</button>`).join("")}</div>
<div id="vox"></div><div class="bar"><button data-inv="1">Invitar</button><button data-out="1">Salir</button></div><p id="smsg" role="status"></p>`;
  if (sala) { drawLog(); drawPeople(); }
}
function drawLog() {
  const l = $("log");
  if (!l) return;
  const end = l.scrollHeight - l.scrollTop - l.clientHeight < 60 || !l.childElementCount;
  l.innerHTML = chat.map(m => `<p class="${m.n === cfg.name ? "mine" : ""}"><b>${esc(m.n)}</b> <span class="dim">${new Date(m.at).toLocaleTimeString("es", {hour: "2-digit", minute: "2-digit"})}</span><br>${onlyEmoji(m.t) ? `<span class="huge">${esc(m.t)}</span>` : linked(m.t)}${thumb(m.t)}</p>`).join("") || '<p class="dim">Todavía no hay mensajes. Escribe el primero.</p>';
  if (end) l.scrollTop = l.scrollHeight;
}
function drawPeople() {
  if (!sala || !$("who")) return;
  const o = Object.entries(people).filter(([id]) => id !== salaUser).map(x => x[1]);
  $("who").textContent = o.length ? "En línea: tú, " + o.map(p => p.name).join(", ") : "Solo estás tú. Buscando a los demás…";
  const v = [...(voice ? ["tú" + (muted ? " (silenciado)" : "")] : []), ...o.filter(p => p.voice).map(p => p.name + (p.muted ? " (silenciado)" : ""))];
  $("vox").innerHTML = `<b>Canal de voz</b><p class="dim" style="margin:4px 0 0">${v.length ? "Hablando: " + esc(v.join(", ")) : "No hay nadie en voz."}</p><div class="bar">${voice ? `<button data-mute="1" aria-pressed="${muted}">${muted ? "Activar micrófono" : "Silenciarme"}</button><button data-voff="1">Salir de voz</button>` : `<button data-von="1">Entrar a voz</button>`}</div>`;
}
const say = t => { if ($("smsg")) $("smsg").textContent = t; };

let act, hist, mine;
async function enter(name, key) {
  cfg = {name, key};
  keep(SKEY, cfg);
  const old = readJson(HKEY, {});
  chat = old.key === key && Array.isArray(old.chat) ? old.chat.map(cleanMsg).filter(Boolean) : [];
  say("Conectando…");
  try {
    const lib = await import(LIB);
    const r = lib.joinRoom({appId: "killer1tato91-dota-ranking", password: key}, "escuadra");
    act = r.makeAction("msg"); hist = r.makeAction("hist");
    mine = r.makeUserState("yo", {name: "", voice: false, muted: false});
    act.onMessage(m => { if (addMsgs([m]) && (document.hidden || (view !== "chat" && innerWidth < 1240))) document.title = `(${++unread}) Ranking Dota 2 de la escuadra`; });
    hist.onMessage(l => addMsgs(l));
    r.onPeerStream((stream, {userId}) => {
      audios[userId]?.remove();
      const a = audios[userId] = document.createElement("audio");
      a.autoplay = true; a.srcObject = stream; a.muted = !voice;
      document.body.append(a);
      a.play().catch(() => {});
    });
    r.onUserJoin(({userId}) => { if (chat.length) hist.send(chat.slice(-100), {target: userId}).catch(() => {}); });
    r.onUserLeave(({userId}) => { sent.delete(userId); audios[userId]?.remove(); delete audios[userId]; sync(); });
    mine.onChange(sync);
    sala = r;
    salaUser = (await r.getSelf()).userId;
    await mine.set({name, voice: false, muted: false});
    drawSala(); sync();
  } catch (e) { sala = null; drawSala(); say("No se pudo conectar. Revisa el internet y prueba otra vez."); }
}
function sync() {
  if (!sala) return;
  people = {};
  for (const [id, p] of Object.entries(mine.getAll())) if (p?.name) people[id] = {name: String(p.name).slice(0, 20), voice: !!p.voice, muted: !!p.muted};
  for (const [id, p] of Object.entries(people)) {
    if (id === salaUser) continue;
    if (voice && p.voice && !sent.has(id)) { sent.add(id); sala.addStream(voice, {target: id}).catch(() => sent.delete(id)); }
    if (!p.voice) { if (voice && sent.has(id)) sala.removeStream(voice, {target: id}); sent.delete(id); audios[id]?.remove(); delete audios[id]; }
  }
  drawPeople();
}
async function voiceOn() {
  say("Pidiendo permiso para el micrófono…");
  try { voice = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}}); }
  catch (e) { voice = null; return say("El navegador no dio permiso para el micrófono. Actívalo en el candado de la barra de dirección."); }
  muted = false; say("");
  Object.values(audios).forEach(a => { a.muted = false; });
  await mine.set({name: cfg.name, voice: true, muted});
  sync();
}
async function voiceOff() {
  if (!voice) return;
  const v = voice;
  voice = null;
  sent.forEach(id => { try { sala.removeStream(v, {target: id}); } catch (e) {} });
  sent.clear();
  v.getTracks().forEach(t => t.stop());
  Object.values(audios).forEach(a => a.remove());
  audios = {};
  await mine.set({name: cfg.name, voice: false, muted: false});
  sync();
}
async function leaveSala() {
  await voiceOff();
  const r = sala;
  sala = null; people = {};
  drawSala();
  await r.leave();
}

document.addEventListener("submit", e => {
  if (e.target.id === "enter") { e.preventDefault(); enter($("sname").value.trim() || "Anónimo", $("skey").value.trim()); }
  if (e.target.id === "say") {
    e.preventDefault();
    const t = $("txt").value.trim();
    if (!t) return;
    const m = {id: crypto.randomUUID(), n: cfg.name, t, at: Date.now()};
    addMsgs([m]);
    act.send(m).catch(() => {});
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
  if (d.mute) { muted = !muted; voice.getAudioTracks().forEach(t => { t.enabled = !muted; }); await mine.set({name: cfg.name, voice: true, muted}); drawPeople(); }
  if (d.out) leaveSala();
  if (d.inv) {
    const url = location.origin + location.pathname + "#sala=" + encodeURIComponent(cfg.key);
    try { await navigator.clipboard.writeText(url); say("Enlace copiado, ya lleva la clave. Mándalo solo a tu grupo."); }
    catch (x) { prompt("Copia este enlace:", url); }
  }
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) { unread = 0; document.title = "Ranking Dota 2 de la escuadra"; } });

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
  if (view === "chat") { unread = 0; document.title = "Ranking Dota 2 de la escuadra"; if ($("log")) $("log").scrollTop = $("log").scrollHeight; }
};
const old0 = readJson(HKEY, {});
if (old0.key && old0.key === cfg.key && Array.isArray(old0.chat)) chat = old0.chat.map(cleanMsg).filter(Boolean);
drawSala();
if (data) draw();
