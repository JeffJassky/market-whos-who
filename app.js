const KEY = "market-labels-v1", $ = s => document.querySelector(s);
const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
let D, tab = "people", cur = null, L = JSON.parse(localStorage.getItem(KEY) || "{}");
const save = () => localStorage.setItem(KEY, JSON.stringify(L));
const ent = c => L[c.id] || (L[c.id] = {});
const nameOf = c => { const e = L[c.id]; return e && e.name !== undefined ? e.name : c.prefill || ""; };
const noteOf = c => { const e = L[c.id]; return e && e.context !== undefined ? e.context : c.note || ""; };
const isNamed = c => nameOf(c).trim() !== "", isExcl = c => !!(L[c.id] && L[c.id].excluded);
const src = (c, i) => `img/${c.id[0]}/${i}.jpg`;
const byId = {};

function progress() {
  const list = D[tab], n = list.filter(isNamed).length;
  $("#bar").style.width = (100 * n / list.length) + "%"; $("#ptxt").textContent = `${n} of ${list.length} named`;
}
function cls(c) { return "card" + (isExcl(c) ? " excl" : isNamed(c) ? " named" : ""); }
function cardEl(c) {
  const b = document.createElement("button"); b.type = "button"; b.className = cls(c); b.dataset.id = c.id;
  b.innerHTML = `<span class="g">${c.thumbs.slice(0, 4).map(i => `<img src="${src(c, i)}" loading="lazy" decoding="async" alt="">`).join("")}<span class="ck">${isExcl(c) ? "–" : "✓"}</span></span><span class="lbl"></span>`;
  b.querySelector(".lbl").textContent = nameOf(c); return b;
}
// two stacks: named on top, unnamed below; keeps each card's original (most frequent first) order
function render() {
  const named = D[tab].filter(isNamed), un = D[tab].filter(c => !isNamed(c));
  const fill = (el, list) => { const f = document.createDocumentFragment(); list.forEach(c => f.append(cardEl(c))); el.replaceChildren(f); };
  fill($("#gNamed"), named); fill($("#gUn"), un);
  $("#cn").textContent = named.length; $("#cu").textContent = un.length;
  $("#noneNamed").hidden = named.length > 0; $("#noneUn").hidden = un.length > 0;
  progress();
}
function refreshCard(c) {
  const b = document.querySelector(`.card[data-id="${c.id}"]`); if (!b) return;
  b.className = cls(c); b.querySelector(".lbl").textContent = nameOf(c); b.querySelector(".ck").textContent = isExcl(c) ? "–" : "✓";
}

// ---- edit sheet ----
// nav list is a snapshot of the section the card was opened from, so "Next" walks the unnamed stack in order
let nav = [], fromUn = false, dirty = false;
function title() {
  if (fromUn) { const left = D[tab].filter(c => !isNamed(c)).length; $("#dtitle").textContent = left ? `${left} not named yet` : "All named"; }
  else $("#dtitle").textContent = `Named · ${nav.indexOf(cur) + 1} of ${nav.length}`;
}
function openCard(c, list) {
  if (list) { nav = list; fromUn = !isNamed(c); }
  cur = c; const i = nav.indexOf(c);
  $("#prev").disabled = i <= 0; $("#next").disabled = i >= nav.length - 1; title();
  $("#photos").innerHTML = c.thumbs.map(t => `<img src="${src(c, t)}" alt="">`).join(""); $("#photos").scrollTop = 0;
  const nm = $("#nm"); nm.value = nameOf(c); nm.placeholder = tab === "animals" ? "Name, or what kind of animal" : "Name";
  $("#cx").value = noteOf(c);
  $("#excl").textContent = isExcl(c) ? "Include in book" : "Leave out of book";
  if ($("#ov").hidden) { $("#ov").hidden = false; document.body.classList.add("lock"); }
  if (fine) nm.focus({ preventScroll: true });
}
function closeSheet() {
  if (!cur) return; const last = cur; cur = null; $("#ov").hidden = true; document.body.classList.remove("lock"); document.activeElement.blur();
  if (dirty) { dirty = false; render();
    // land on the next unnamed card so she can keep going from where she left off
    const i = nav.indexOf(last), nxt = nav.slice(i + 1).find(c => !isNamed(c)) || nav.slice(0, i).reverse().find(c => !isNamed(c));
    const target = fromUn && nxt ? document.querySelector(`.card[data-id="${nxt.id}"]`) : document.querySelector(`.card[data-id="${last.id}"]`);
    if (target) target.scrollIntoView({ block: "center" });
  }
  const b = document.querySelector(`.card[data-id="${last.id}"]`); if (b && fine) b.focus({ preventScroll: true });
}
function step(d) {
  let i = nav.indexOf(cur) + d;
  if (fromUn && d > 0) while (i < nav.length && isNamed(nav[i])) i++; // skip ones already named
  if (i >= 0 && i < nav.length) openCard(nav[i]); else closeSheet();
}
function onGrid(e) {
  const b = e.target.closest(".card"); if (!b) return; const c = byId[b.dataset.id];
  openCard(c, isNamed(c) ? D[tab].filter(isNamed) : D[tab].filter(x => !isNamed(x)));
}
$("#gNamed").addEventListener("click", onGrid); $("#gUn").addEventListener("click", onGrid);
$("#nm").addEventListener("input", e => {
  const was = isNamed(cur), en = ent(cur); en.name = e.target.value; if (!en.name.trim()) delete en.excluded; save();
  if (was !== isNamed(cur)) dirty = true; refreshCard(cur); progress(); title();
});
$("#cx").addEventListener("input", e => { ent(cur).context = e.target.value; save(); });
$("#excl").onclick = () => { ent(cur).excluded = !isExcl(cur); save(); refreshCard(cur); $("#excl").textContent = isExcl(cur) ? "Include in book" : "Leave out of book"; };
$("#form").addEventListener("submit", e => { e.preventDefault(); step(1); });
$("#nm").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); step(1); } });
$("#prev").onclick = () => step(-1); $("#next").onclick = () => step(1); $("#x").onclick = closeSheet;
$("#ov").addEventListener("click", e => { if (e.target.id === "ov") closeSheet(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("#exp").hidden) $("#exp").hidden = true; else closeSheet(); }
  if (cur && e.target.tagName !== "TEXTAREA" && (e.metaKey || e.altKey)) { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }
});

// keep bottom sheet inside the visible area when the phone keyboard opens
if (window.visualViewport) {
  const vv = visualViewport, fit = () => { document.documentElement.style.setProperty("--vvh", vv.height + "px"); document.documentElement.style.setProperty("--vvt", vv.offsetTop + "px"); };
  vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); fit();
}

// ---- tabs, filter, help ----
document.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
  tab = b.dataset.tab; document.querySelectorAll(".seg button").forEach(x => x.classList.toggle("on", x === b)); render(); window.scrollTo(0, 0);
});
$("#jump").onclick = () => $("#secU .shead").scrollIntoView({ behavior: "smooth" });
$("#hide").onclick = () => { $("#help").hidden = true; localStorage.help = 1; };
if (localStorage.help) $("#help").hidden = true;

// ---- export ----
function buildExport() {
  const who = $("#who").value.trim(); localStorage.who = who;
  const rows = [...D.people, ...D.animals].map(c => {
    const e = L[c.id] || {}, name = nameOf(c).trim();
    return { id: c.id, kind: c.id[0] === "p" ? "person" : "animal", name, context: noteOf(c).trim(), include_in_book: !!name && !e.excluded, prefilled_name: c.prefill || "", detection_ids: c.members };
  }).filter(r => r.name || r.context || L[r.id]);
  return { exported_at: new Date().toISOString(), labeled_by: who, named_people: rows.filter(r => r.kind === "person" && r.name).length, named_animals: rows.filter(r => r.kind === "animal" && r.name).length, entries: rows };
}
$("#export").onclick = () => {
  $("#who").value = localStorage.who || ""; const x = buildExport();
  $("#stat").textContent = `${x.named_people} people and ${x.named_animals} animals named. You can export again any time.`; $("#msg").textContent = "";
  $("#exp").hidden = false;
};
$("#ex").onclick = () => $("#exp").hidden = true; $("#exp").addEventListener("click", e => { if (e.target.id === "exp") $("#exp").hidden = true; });
const fname = () => `market-names-${new Date().toISOString().slice(0, 10)}.json`;
$("#share").onclick = async () => {
  const text = JSON.stringify(buildExport(), null, 1), file = new File([text], fname(), { type: "application/json" });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Market names" }); return $("#msg").textContent = "Sent."; } } catch (e) { if (e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = fname(); a.click(); $("#msg").textContent = "Saved to your downloads.";
};
$("#copy").onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(buildExport(), null, 1)); $("#msg").textContent = "Copied. Paste it into a message."; } catch { $("#msg").textContent = "Couldn’t copy. Use the file button instead."; } };

fetch("data.json").then(r => r.json()).then(d => { D = d; for (const c of [...d.people, ...d.animals]) byId[c.id] = c; render(); });
