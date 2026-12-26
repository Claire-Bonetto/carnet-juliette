const CATS = ["urgence", "aujourdhui", "semaine", "planifier", "deleguer", "refuser"];
const LABEL = { urgence: "Urgence", aujourdhui: "Aujourd'hui", semaine: "Cette semaine", planifier: "Planifier", deleguer: "Déléguer", refuser: "Refuser" };
const LIEUX = ["terrain", "bureau", "perso"];
const LIEU_LABEL = { terrain: "🐴 Terrain", bureau: "💻 Bureau", perso: "🏡 Perso" };
let filter = "";
const GOALS = [
  { id: "pensions", name: "Pensions pleines", detail: "Passer de 6 à 8 pensionnaires d'ici juin 2027", pct: 75 },
  { id: "sante", name: "Chevaux en forme", detail: "Zéro urgence évitable : véto, maréchal, foin anticipés", pct: 60 },
  { id: "soirees", name: "Journées courtes, bien choisies", detail: "Mes 3 tâches du jour faites avant la sortie d'école", pct: 40 }
];
const MANTRAS = [
  "Trois choses bien faites valent mieux que dix commencées.",
  "Je fais ce métier pour les chevaux, pas pour le téléphone.",
  "Ce qui n'a pas d'objectif peut attendre, ou être refusé.",
  "Ma journée est courte : je choisis 3 choses, pas 10."
];
const SAMPLE = [
  { t: "Rappeler le véto pour Tango, boiterie antérieur droit", c: "urgence", g: "sante", l: "terrain" },
  { t: "Commander 40 bottes de foin avant jeudi", c: "aujourdhui", g: "sante", l: "bureau" },
  { t: "Relancer Mme Arnaud, pension de novembre impayée", c: "aujourdhui", g: "pensions", p: 1, l: "bureau" },
  { t: "Envoyer le devis au propriétaire de Quaya", c: "aujourdhui", g: "pensions", p: 1, l: "bureau" },
  { t: "RDV maréchal pour 4 chevaux", c: "semaine", g: "sante", l: "bureau" },
  { t: "Réparer la clôture du paddock nord", c: "planifier", g: "sante", l: "terrain" },
  { t: "Abreuvoirs paddock 2 : au palefrenier samedi", c: "deleguer", g: "soirees", l: "terrain" },
  { t: "Organiser la sortie club de décembre", c: "refuser", g: null, l: "terrain" },
  { t: "Réunion parents-profs jeudi 16 h 45", c: "semaine", g: "soirees", l: "perso" },
  { t: "Déclarer la TVA du trimestre", c: "planifier", g: "pensions", l: "bureau" }
];

let state, mantraIdx = 0;
const KEY = "carnet-juliette-v2";
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.tasks)) return s; } catch (e) {}
  return fresh();
}
function fresh() { return { tasks: SAMPLE.map((x, i) => ({ id: i + 1, done: false, ...x })), next: 100 }; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

// Tri très simple par mots-clés, pour la démo.
function guess(text) {
  const s = text.toLowerCase();
  const has = (...w) => w.some(x => s.includes(x));
  const pension = has("pension", "propriétaire", "proprio", "facture", "paiement", "impayé", "devis");
  let g = null;
  if (pension) g = "pensions";
  else if (has("véto", "veto", "maréchal", "foin", "vermifuge", "clôture", "cloture", "boite", "colique", "vaccin", "paddock", "box")) g = "sante";
  else if (has("école", "ecole", "enfant", "palefrenier", "déléguer")) g = "soirees";
  let c = "semaine";
  if (has("colique", "boite", "boiterie", "blessé", "blessure", "fièvre", "saigne", "échappé", "coupure", "ne mange")) c = "urgence";
  else if (has("aujourd", "ce matin", "ce soir", "tout de suite")) c = "aujourdhui";
  else if (!g) c = "refuser";
  let l = "terrain";
  if (has("enfant", "école", "ecole", "médecin", "pédiatre", "maison", "courses", "anniversaire", "nounou", "perso")) l = "perso";
  else if (pension || has("compta", "tva", "banque", "assurance", "mail", "appeler", "rappeler", "commander", "rdv", "rendez-vous", "urssaf", "msa", "papiers")) l = "bureau";
  if (l === "perso" && !g) { g = "soirees"; if (c === "refuser") c = "semaine"; }
  return { c, g, l, p: pension ? 1 : 0 };
}

function isEvening() { return document.getElementById("evening").checked; }
function todayCount() { return state.tasks.filter(t => t.c === "aujourdhui").length; }

function lineHTML(t) {
  const goal = GOALS.find(g => g.id === t.g);
  const obj = goal ? `<span class="obj">→ ${goal.name}</span>` : `<span class="obj none">Sans objectif : à refuser ?</span>`;
  let act = "";
  if (t.c !== "aujourdhui" && t.c !== "urgence") act = `<button class="act" data-up="${t.id}" type="button">Aujourd'hui ↑</button>`;
  else if (t.c === "aujourdhui") act = `<button class="act" data-down="${t.id}" type="button">Plus tard</button>`;
  return `<li class="${t.done ? "done" : ""}">
    <input class="check" type="checkbox" id="c${t.id}" data-done="${t.id}" ${t.done ? "checked" : ""} aria-label="Fait">
    <div class="txt">
      <div class="line1"><button class="cat ${t.c}" data-cycle="${t.id}" type="button" title="Changer la catégorie">${LABEL[t.c]}</button><label for="c${t.id}">${esc(t.t)}</label></div>
      ${t.info ? `<span class="extra">${esc(t.info)}</span>` : ""}
      <div class="meta">${t.date ? `<span class="dchip">📅 ${esc(whenLabel(t.date, t.heure))}</span>` : ""}<button class="lieu" data-lieu="${t.id}" type="button" title="Changer : terrain, bureau, perso">${LIEU_LABEL[t.l || "terrain"]}</button>${obj}</div>
    </div>${act}</li>`;
}
function esc(s) { return String(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])); }

function render() {
  const eve = isEvening();
  const visible = t => !(eve && t.p && t.c !== "urgence") && (!filter || (t.l || "terrain") === filter);
  const urg = state.tasks.filter(t => t.c === "urgence");
  const today = state.tasks.filter(t => t.c === "aujourdhui" && visible(t));
  const later = state.tasks.filter(t => !["urgence", "aujourdhui"].includes(t.c) && visible(t))
    .sort((a, b) => CATS.indexOf(a.c) - CATS.indexOf(b.c));
  const hidden = state.tasks.filter(t => eve && t.p && t.c !== "urgence" && (!filter || (t.l || "terrain") === filter)).length;

  document.getElementById("urgSec").hidden = urg.length === 0;
  document.getElementById("urgList").innerHTML = urg.map(lineHTML).join("");
  document.getElementById("todayList").innerHTML = today.length ? today.map(lineHTML).join("")
    : `<li class="empty">Rien pour aujourd'hui. Choisis tes 3 le matin.</li>`;
  document.getElementById("slots").textContent = `${todayCount()} / 3`;
  document.getElementById("laterList").innerHTML = later.map(lineHTML).join("") || `<li class="empty">Rien en attente.</li>`;
  const nn = document.getElementById("nightNote");
  nn.hidden = !(eve && hidden);
  nn.textContent = `Temps des enfants : ${hidden} sujet${hidden > 1 ? "s" : ""} de pension attend${hidden > 1 ? "ent" : ""} demain 8 h.`;

  document.getElementById("mantra").textContent = MANTRAS[mantraIdx % MANTRAS.length];
  document.getElementById("goals").innerHTML = GOALS.map(g =>
    `<div class="goal"><b>${g.name}</b><span>${g.detail}</span><div class="bar"><i style="width:${g.pct}%"></i></div></div>`).join("");
}

let toastTimer;
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.hidden = true, 2600);
}

function setCat(t, c) {
  if (c === "aujourdhui" && t.c !== "aujourdhui" && todayCount() >= 3) {
    toast("3 maximum aujourd'hui. Sors-en une d'abord.");
    return false;
  }
  t.c = c; return true;
}

document.addEventListener("click", e => {
  const f = e.target.closest("[data-filter]");
  if (f) {
    filter = f.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(x => x.setAttribute("aria-pressed", x === f ? "true" : "false"));
    render(); return;
  }
  const lb = e.target.closest("[data-lieu]");
  if (lb) {
    const t = state.tasks.find(x => x.id === +lb.dataset.lieu);
    t.l = LIEUX[(LIEUX.indexOf(t.l || "terrain") + 1) % LIEUX.length];
    save(); render(); return;
  }
  const b = e.target.closest("[data-cycle],[data-up],[data-down]");
  if (!b) return;
  const id = +(b.dataset.cycle || b.dataset.up || b.dataset.down);
  const t = state.tasks.find(x => x.id === id);
  if (b.dataset.up) setCat(t, "aujourdhui");
  else if (b.dataset.down) setCat(t, "semaine");
  else {
    let i = CATS.indexOf(t.c);
    for (let k = 0; k < CATS.length; k++) { i = (i + 1) % CATS.length; if (setCat(t, CATS[i])) break; }
  }
  save(); render();
});
document.addEventListener("change", e => {
  if (e.target.dataset.done) {
    const t = state.tasks.find(x => x.id === +e.target.dataset.done);
    t.done = e.target.checked; save(); render();
  }
});

document.getElementById("drop").addEventListener("click", () => {
  const input = document.getElementById("input");
  const lines = input.value.split("\n").map(s => s.trim()).filter(Boolean);
  if (!lines.length) { toast("Écris ou dicte une tâche d'abord."); return; }
  const msgs = [];
  lines.forEach(line => {
    const g = guess(line);
    if (g.c === "aujourdhui" && todayCount() >= 3) g.c = "semaine";
    state.tasks.push({ id: state.next++, t: line, done: false, ...g });
    msgs.push(LABEL[g.c] + (g.g ? "" : ", sans objectif"));
  });
  input.value = ""; save(); render();
  toast(lines.length === 1 ? `Déposé : ${msgs[0]}.` : `${lines.length} tâches déposées et triées.`);
});

// Le micro : la dictée du clavier du téléphone marche dans le champ. Le vrai micro viendra dans l'appli.
document.getElementById("mic").addEventListener("click", () => {
  document.getElementById("input").focus();
  toast("Touche le micro de ton clavier et parle.");
});
document.getElementById("nextMantra").addEventListener("click", () => { mantraIdx++; render(); });
document.getElementById("evening").addEventListener("change", render);
document.getElementById("reset").addEventListener("click", () => { state = fresh(); save(); render(); renderMail(); toast("Exemple remis."); });

// ---------- Onglet Mails ----------
function whenLabel(date, heure) {
  if (!date) return "Sans date";
  const dt = new Date(date + "T12:00:00");
  if (isNaN(dt)) return date;
  let s = dt.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
  if (heure) s += " · " + heure.replace(":", " h ");
  return s;
}
function catForDate(date) {
  if (!date) return "semaine";
  const days = (new Date(date + "T12:00:00") - new Date()) / 86400000;
  return days <= 7 ? "semaine" : "planifier";
}
function showTab(name) {
  const mail = name === "mail";
  document.getElementById("viewMail").hidden = !mail;
  document.getElementById("viewDay").hidden = mail;
  document.getElementById("tabMail").setAttribute("aria-selected", mail);
  document.getElementById("tabDay").setAttribute("aria-selected", !mail);
}
document.getElementById("tabDay").addEventListener("click", () => showTab("day"));
document.getElementById("tabMail").addEventListener("click", () => showTab("mail"));

function renderMail() {
  const list = state.pending || [];
  const badge = document.getElementById("mailBadge");
  badge.hidden = !list.length; badge.textContent = list.length;
  document.getElementById("askCount").textContent = list.length ? `${list.length} à trier` : "";
  const ul = document.getElementById("mailList");
  if (!list.length) { ul.innerHTML = `<li class="empty">Rien à trier. Colle des mails au-dessus.</li>`; return; }
  ul.innerHTML = list.map(m => `<li class="mail">
    <span class="when">📅 ${esc(whenLabel(m.date, m.heure))}${m.lieu ? " · " + esc(m.lieu) : ""}</span>
    <b>${esc(m.titre)}</b>
    ${m.a_prevoir ? `<span class="info">${esc(m.a_prevoir)}</span>` : ""}
    ${m.source ? `<span class="src">De : ${esc(m.source)}</span>` : ""}
    <div class="ask"><span>Ajouter à l'agenda ?</span>
      <button class="yes" type="button" data-yes="${m.id}">Oui</button>
      <button class="no" type="button" data-no="${m.id}">Non</button></div>
  </li>`).join("");
}
document.getElementById("mailList").addEventListener("click", e => {
  const y = e.target.closest("[data-yes]"), n = e.target.closest("[data-no]");
  if (!y && !n) return;
  const id = +(y ? y.dataset.yes : n.dataset.no);
  const m = state.pending.find(x => x.id === id);
  state.pending = state.pending.filter(x => x.id !== id);
  if (y && m) {
    const info = [m.lieu, m.a_prevoir].filter(Boolean).join(" · ");
    state.tasks.push({ id: state.next++, t: m.titre, c: catForDate(m.date), g: "soirees", l: "perso", done: false, date: m.date, heure: m.heure, info });
    toast("Ajouté dans Perso.");
  } else toast("Oublié.");
  save(); render(); renderMail();
});

const DEMO_MAILS = `De : Chorale des Petits Chanteurs
Objet : Répétition générale
Bonjour aux parents, la répétition générale du concert de printemps aura lieu le samedi 9 janvier 2027 de 10 h à 12 h à la salle des fêtes. Merci de prévoir une tenue blanche et une gourde.

De : Mairie, service scolaire
Objet : Inscriptions cantine février
Les inscriptions à la cantine pour le mois de février sont ouvertes jusqu'au 15 janvier 2027 sur le portail famille. Passé ce délai, aucune inscription ne sera prise.

De : Boutique Équi-Mode
Objet : -30 % sur toute la collection d'hiver !
Profitez de nos soldes exceptionnelles…`;
// Lecture des mails sans Claude : on repère les dates en français et la phrase qui les contient.
const MOIS = { janvier: 1, janv: 1, fevrier: 2, février: 2, fevr: 2, févr: 2, fev: 2, fév: 2, mars: 3, avril: 4, avr: 4, mai: 5, juin: 6, juillet: 7, juil: 7, aout: 8, août: 8, septembre: 9, sept: 9, octobre: 10, oct: 10, novembre: 11, nov: 11, decembre: 12, décembre: 12, dec: 12, déc: 12 };
const RE_DATE_MOT = /(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+)?(\d{1,2})(?:er)?\s+(janvier|janv\.?|f[ée]vrier|f[ée]vr?\.?|mars|avril|avr\.?|mai|juin|juillet|juil\.?|ao[uû]t|septembre|sept\.?|octobre|oct\.?|novembre|nov\.?|d[ée]cembre|d[ée]c\.?)(?:\s+(\d{4}))?/gi;
const RE_DATE_NUM = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g;
const RE_HEURE = /\b(\d{1,2})\s?(?:h|:)\s?(\d{2})?\b/i;

function pad(n) { return String(n).padStart(2, "0"); }
function isoDate(j, m, a) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let an = a ? (a < 100 ? 2000 + a : a) : today.getFullYear();
  let dt = new Date(an, m - 1, j);
  if (dt.getMonth() !== m - 1) return null;
  if (!a && dt < today) { an++; dt = new Date(an, m - 1, j); }
  return `${an}-${pad(m)}-${pad(j)}`;
}
function splitMails(text) {
  const parts = text.split(/\n(?=\s*(?:De|From|Expéditeur)\s*:)/i).map(s => s.trim()).filter(Boolean);
  return parts.length ? parts : [text];
}
function shorten(s, n) { s = s.replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trim() + "…" : s; }
function extractEvents(text) {
  const out = []; let sansDate = 0;
  for (const mail of splitMails(text)) {
    const objet = (mail.match(/^\s*(?:Objet|Subject)\s*:\s*(.+)$/im) || [])[1];
    let de = (mail.match(/^\s*(?:De|From|Expéditeur)\s*:\s*(.+)$/im) || [])[1];
    if (de) de = de.replace(/<[^>]*>/g, "").replace(/["']/g, "").trim() || de;
    const corps = mail.replace(/^\s*(?:De|From|Expéditeur|Objet|Subject|À|To|Date|Envoyé|Sent)\s*:.*$/gim, " ");
    const phrases = corps.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
    const trouves = [];
    for (let i = 0; i < phrases.length; i++) {
      const ph = phrases[i];
      const dates = [];
      for (const m of ph.matchAll(RE_DATE_MOT)) {
        const cle = m[2].toLowerCase().replace(".", "");
        const iso = isoDate(+m[1], MOIS[cle], m[3] ? +m[3] : null);
        if (iso) dates.push(iso);
      }
      for (const m of ph.matchAll(RE_DATE_NUM)) {
        const iso = isoDate(+m[1], +m[2], m[3] ? +m[3] : null);
        if (iso && +m[2] <= 12) dates.push(iso);
      }
      if (!dates.length) continue;
      // La phrase avec la date, plus la suivante si elle n'a pas sa propre date (ex. « Départ 8 h 45. »).
      let bloc = ph.replace(/^(bonjour|bonsoir|chers parents|chères familles)[^,]*,\s*/i, "");
      const suite = phrases[i + 1];
      if (suite && !RE_DATE_MOT.test(suite) && !/\b\d{1,2}\/\d{1,2}\b/.test(suite) && !/^(cordialement|merci (pour|à|beaucoup|d'avance)|bien à vous|bonne)/i.test(suite)) bloc += " " + suite;
      RE_DATE_MOT.lastIndex = 0;
      const h = bloc.replace(RE_DATE_NUM, " ").match(RE_HEURE);
      const heure = h && +h[1] < 24 ? `${pad(+h[1])}:${h[2] || "00"}` : null;
      bloc = bloc.charAt(0).toUpperCase() + bloc.slice(1);
      for (const date of new Set(dates)) trouves.push({ date, heure, phrase: bloc });
    }
    if (!trouves.length) { sansDate++; continue; }
    for (const t of trouves) {
      if (out.some(o => o.date === t.date && o.a_prevoir === shorten(t.phrase, 240))) continue;
      out.push({
        titre: shorten(objet || t.phrase, 70),
        date: t.date, heure: t.heure, lieu: null,
        a_prevoir: shorten(t.phrase, 240),
        source: de ? shorten(de, 60) : null
      });
    }
  }
  return { items: out, sansDate };
}

function addPending(items) {
  state.pending = state.pending || [];
  items.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"))
    .forEach(x => state.pending.push({ id: state.next++, ...x }));
  save(); renderMail();
}
function readMails(text) {
  const { items, sansDate } = extractEvents(text);
  addPending(items);
  const status = document.getElementById("mailStatus");
  let msg = items.length ? `${items.length} date${items.length > 1 ? "s" : ""} trouvée${items.length > 1 ? "s" : ""}. Dis oui ou non pour chacune.` : "Aucune date trouvée dans ces mails.";
  if (sansDate) msg += ` ${sansDate} mail${sansDate > 1 ? "s" : ""} sans date ignoré${sansDate > 1 ? "s" : ""}.`;
  status.textContent = msg;
}
document.getElementById("mailGo").addEventListener("click", () => {
  const inp = document.getElementById("mailInput");
  const text = inp.value.trim();
  if (!text) { toast("Colle au moins un mail d'abord."); return; }
  inp.value = "";
  readMails(text);
});
document.getElementById("mailDemo").addEventListener("click", () => readMails(DEMO_MAILS));

const d = new Date();
const dayNum = Math.floor(d.getTime() / 86400000);
document.getElementById("helloMantra").textContent = "« " + MANTRAS[dayNum % MANTRAS.length] + " »";
mantraIdx = dayNum + 1;
document.getElementById("date").textContent = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
state = load();
render();
renderMail();
