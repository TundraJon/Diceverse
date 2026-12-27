// Diceverse avatar picker — Stage 8. Edit screens only; load avatar-picker.css.
// Tabs + locks, true-random (current pick included), Export/Import clipboard.
// No PNG export in games. Import overwrites locks (locks guard randomizer only).
import { cleanAvatar, withAge, withGender, avatarSVG, encodeAvatar,
  parseAvatarCode, hairOptions, SKIN_TONES, HAIR_COLORS, FAVORITES,
  HAIR_LABELS, BEARD_ORDER, BEARD_LABELS } from "./avatar-core.js";

export const CATEGORIES = [
  { key: "skin", label: "Skin", color: true },
  { key: "hair", label: "Hair", color: false },
  { key: "hairColor", label: "Hair color", color: true },
  { key: "beard", label: "Beard", color: false },
  { key: "favorite", label: "Favorite color", color: true },
];
const pick = (pool, rng) => pool[Math.floor(rng() * pool.length)];
// Pure randomizer (testable): rerolls unlocked categories from ALL valid
// options including the current pick; Favorite only among untaken.
// Age/Gender/name untouched. Returns null when everything visible is locked.
export function randomizePlayer(player, locks = {}, takenFavorites = [], rng = Math.random) {
  let p = cleanAvatar(player, takenFavorites);
  // Unchosen draft: adult/male defaults, favorite stays "none" unless the
  // Favorite category is rerolled below (then it gets an untaken Favorite).
  if (p.age === "none") p = { ...p, age: "adult", style: "male" };
  const taken = new Set([...(takenFavorites || [])].filter(f => FAVORITES[f]));
  const beardAvail = p.age === "adult" && p.style === "male";
  const visible = CATEGORIES.filter(c => c.key !== "beard" || beardAvail);
  if (visible.every(c => locks[c.key])) return null;
  const next = { ...p };
  if (!locks.skin) next.tone = pick([0,1,2,3,4,5], rng);
  if (!locks.hair) next.hair = pick(hairOptions(p.age, p.style), rng);
  if (!locks.hairColor) next.hairColor = pick(Object.keys(HAIR_COLORS), rng);
  if (!locks.beard && beardAvail) next.beard = pick(BEARD_ORDER, rng);
  if (!locks.favorite) {
    const pool = Object.keys(FAVORITES).filter(f => !taken.has(f));
    if (pool.length) next.favorite = pick(pool, rng);
  }
  return cleanAvatar(next, takenFavorites);
}
// Pure import (testable): strict; bad code changes nothing. A taken Favorite
// imports everything else and keeps the current Favorite -- or, when the
// current player has none yet, falls back to the first untaken Favorite.
export function applyImport(player, code, takenFavorites = []) {
  const parsed = parseAvatarCode(code, takenFavorites);
  if (!parsed.ok) return { ok: false, error: parsed.error, player: cleanAvatar(player, takenFavorites) };
  const current = cleanAvatar(player, takenFavorites);
  const next = { ...parsed.player };
  if (parsed.favoriteTaken)
    next.favorite = current.favorite !== "none" ? current.favorite
      : (Object.keys(FAVORITES).find(f =>
          ![...(takenFavorites || [])].filter(x => FAVORITES[x]).includes(f)) || "none");
  return { ok: true, favoriteTaken: parsed.favoriteTaken,
    player: cleanAvatar(next, takenFavorites) };
}

const LOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
  '<path class="dv-shackle-open" d="M8 11V7a4 4 0 0 1 7.8-1.2"/>' +
  '<path class="dv-shackle-closed" d="M8 11V7a4 4 0 0 1 8 0v4"/>' +
  '<rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" stroke="none"/></svg>';
const cap = s => s[0].toUpperCase() + s.slice(1);

// createAvatarPicker(container, {player, takenFavorites, onChange, onPreview})
// Host owns/saves state: onChange(player) fires after every change.
// onPreview(svgEl, player) lets the host attach the animation scheduler.
export function createAvatarPicker(container, opts = {}) {
  const taken = () => opts.takenFavorites || [];
  // Editing an unchosen seat: adult/male draft defaults, but favorite stays
  // "none" (black indicator) until the user picks/rerolls/imports one --
  // opening the picker never silently takes a Favorite.
  const asDraft = p => p.age === "none" ? { ...p, age: "adult", style: "male", favorite: "none" } : p;
  let player = asDraft(cleanAvatar(opts.player || { age: "adult", style: "male", favorite: "none" }, taken()));
  const locks = { skin: false, hair: false, hairColor: false, beard: false, favorite: false };
  let activeTab = "skin";
  container.innerHTML = "";
  container.classList.add("dv-picker");
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  // Name
  const nameLabel = el("label", "dv-field-label", "Name (up to 12 characters)");
  const nameInput = el("input", "dv-name");
  nameInput.type = "text"; nameInput.maxLength = 12;
  nameInput.placeholder = "Player name"; nameInput.autocomplete = "off";
  nameInput.value = player.name;
  nameLabel.appendChild(nameInput); container.appendChild(nameLabel);
  // Preview
  const stage = el("div", "dv-preview-stage"); container.appendChild(stage);
  // Age / Gender
  const ageStyle = el("div", "dv-age-style"); container.appendChild(ageStyle);
  const segmented = (label, values, get, set) => {
    const wrap = el("div");
    wrap.appendChild(el("span", "dv-group-label", label));
    const group = el("div", "dv-segmented"); group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    const btns = values.map(v => {
      const b = el("button", "", cap(v)); b.type = "button"; b.dataset.value = v;
      b.addEventListener("click", () => set(v));
      group.appendChild(b); return b;
    });
    wrap.appendChild(group); ageStyle.appendChild(wrap);
    return () => btns.forEach(b =>
      b.setAttribute("aria-pressed", b.dataset.value === get() ? "true" : "false"));
  };
  const syncAge = segmented("Age", ["child", "adult"], () => player.age, v => {
    player = withAge(player, v, taken()); render(); emit();
  });
  const syncGender = segmented("Gender", ["male", "female"], () => player.style, v => {
    player = withGender(player, v, taken()); render(); emit();
  });
  // Tabs + panel
  const tabBar = el("div", "dv-tab-bar"); tabBar.setAttribute("role", "tablist");
  tabBar.setAttribute("aria-label", "Avatar part categories");
  container.appendChild(tabBar);
  const panel = el("div", "dv-part-panel"); panel.setAttribute("role", "tabpanel");
  container.appendChild(panel);
  const visibleCats = () => CATEGORIES.filter(c =>
    c.key !== "beard" || (player.age === "adult" && player.style === "male"));
  function renderTabs() {
    if (!visibleCats().some(c => c.key === activeTab)) activeTab = "hair";
    tabBar.innerHTML = "";
    for (const cat of visibleCats()) {
      const tab = el("div", "dv-part-tab" + (cat.key === activeTab ? " selected" : ""));
      const sel = el("button", "dv-tab-select", cat.label); sel.type = "button";
      sel.setAttribute("role", "tab");
      sel.setAttribute("aria-selected", cat.key === activeTab ? "true" : "false");
      sel.addEventListener("click", () => { activeTab = cat.key; renderTabs(); renderPanel(); });
      sel.addEventListener("keydown", e => {
        const keys = visibleCats().map(c => c.key);
        const i = keys.indexOf(activeTab); let next = null;
        if (e.key === "ArrowRight") next = keys[(i + 1) % keys.length];
        else if (e.key === "ArrowLeft") next = keys[(i - 1 + keys.length) % keys.length];
        else if (e.key === "Home") next = keys[0];
        else if (e.key === "End") next = keys[keys.length - 1];
        if (next) { e.preventDefault(); activeTab = next; renderTabs(); renderPanel();
          tabBar.querySelector(".selected .dv-tab-select")?.focus(); }
      });
      const lock = el("button", "dv-tab-lock"); lock.type = "button";
      lock.innerHTML = LOCK_SVG;
      lock.setAttribute("aria-pressed", locks[cat.key] ? "true" : "false");
      lock.setAttribute("aria-label",
        `${locks[cat.key] ? "Unlock" : "Lock"} ${cat.label} for randomize`);
      lock.title = lock.getAttribute("aria-label");
      lock.addEventListener("click", () => {
        locks[cat.key] = !locks[cat.key]; renderTabs(); renderActions();
      });
      tab.append(sel, lock); tabBar.appendChild(tab);
    }
  }
  function optionBtn({ label, ariaLabel, selected, swatch, disabled, taken: isTaken, onClick }) {
    const b = el("button", "dv-opt" + (swatch ? " dv-color-opt" : "") + (isTaken ? " taken" : ""));
    b.type = "button";
    b.setAttribute("aria-pressed", selected ? "true" : "false");
    b.setAttribute("aria-label", ariaLabel);
    if (disabled) b.disabled = true;
    if (swatch) { b.style.background = swatch; b.title = ariaLabel; }
    else b.appendChild(el("span", "dv-opt-label", label));
    b.addEventListener("click", () => { onClick(); render(); emit(); });
    return b;
  }
  function renderPanel() {
    panel.innerHTML = "";
    const cat = CATEGORIES.find(c => c.key === activeTab);
    const wrap = el("div", "dv-options" + (cat.color ? " dv-color-options" : ""));
    wrap.setAttribute("role", "group"); wrap.setAttribute("aria-label", cat.label + " options");
    const takenSet = new Set(taken().filter(f => FAVORITES[f]));
    if (activeTab === "skin")
      SKIN_TONES.forEach((color, tone) => wrap.appendChild(optionBtn({
        ariaLabel: `Skin: Tone ${tone}`, selected: player.tone === tone, swatch: color,
        onClick: () => player = { ...player, tone } })));
    else if (activeTab === "hair")
      hairOptions(player.age, player.style).forEach(hair => wrap.appendChild(optionBtn({
        label: HAIR_LABELS[hair], ariaLabel: `Hair: ${HAIR_LABELS[hair]}`,
        selected: player.hair === hair, onClick: () => player = { ...player, hair } })));
    else if (activeTab === "hairColor")
      Object.entries(HAIR_COLORS).forEach(([value, color]) => wrap.appendChild(optionBtn({
        ariaLabel: `Hair color: ${cap(value)}`, selected: player.hairColor === value,
        swatch: color, onClick: () => player = { ...player, hairColor: value } })));
    else if (activeTab === "beard")
      BEARD_ORDER.forEach(beard => wrap.appendChild(optionBtn({
        label: BEARD_LABELS[beard], ariaLabel: `Beard: ${BEARD_LABELS[beard]}`,
        selected: player.beard === beard, onClick: () => player = { ...player, beard } })));
    else if (activeTab === "favorite") {
      if (player.favorite === "none") {
        const note = el("p", "dv-none-note",
          "No Favorite color chosen yet — shown black, and no Favorite is taken. Pick one to claim it.");
        panel.appendChild(note);
      }
      Object.entries(FAVORITES).forEach(([value, color]) => {
        const isTaken = takenSet.has(value);
        wrap.appendChild(optionBtn({
          ariaLabel: `Favorite color: ${cap(value)}${isTaken ? " (taken)" : ""}`,
          selected: player.favorite === value, swatch: color,
          disabled: isTaken, taken: isTaken,
          onClick: () => player = { ...player, favorite: value } }));
      });
    }
    panel.appendChild(wrap);
  }
  // Actions: Randomize / Export / Import (no PNG in games)
  const actions = el("div", "dv-actions"); container.appendChild(actions);
  const status = el("p", "dv-action-status"); status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite"); status.hidden = true; container.appendChild(status);
  const codeBox = el("div", "dv-code-box"); codeBox.hidden = true;
  codeBox.appendChild(el("label", "", "Avatar code"));
  const codeInput = el("input", "dv-code"); codeInput.type = "text";
  codeInput.readOnly = true; codeInput.autocomplete = "off"; codeInput.spellcheck = false;
  codeInput.addEventListener("click", () => codeInput.select());
  codeBox.appendChild(codeInput); container.appendChild(codeBox);
  const pasteBox = el("div", "dv-paste-box"); pasteBox.hidden = true;
  pasteBox.appendChild(el("label", "", "Paste avatar code"));
  const pasteInput = el("textarea", "dv-paste"); pasteInput.rows = 2;
  pasteInput.placeholder = "DV1|…"; pasteInput.autocomplete = "off";
  pasteInput.spellcheck = false; pasteBox.appendChild(pasteInput);
  const pasteActions = el("div", "dv-paste-actions");
  const pasteBtn = el("button", "dv-primary", "Import this code"); pasteBtn.type = "button";
  const pasteCancel = el("button", "", "Cancel"); pasteCancel.type = "button";
  pasteActions.append(pasteBtn, pasteCancel); pasteBox.appendChild(pasteActions);
  container.appendChild(pasteBox);
  const setStatus = (msg, kind) => {
    status.textContent = msg;
    status.className = "dv-action-status" + (kind ? " " + kind : "");
    status.hidden = false;
  };
  function doImport(code) {
    const hadFavorite = player.favorite !== "none";
    const res = applyImport(player, code, taken());
    if (!res.ok) {
      setStatus("Import failed — " + res.error + ". Nothing changed.", "error");
      return false;
    }
    player = res.player; // locks untouched: Import overwrites locked values
    nameInput.value = player.name;
    pasteBox.hidden = true; pasteInput.value = "";
    render(); emit();
    let msg = player.name ? `Imported ${player.name}.` : "Imported avatar.";
    if (res.favoriteTaken)
      msg += " That Favorite color is taken by another player, so " +
        (player.favorite === "none" ? "no Favorite color was assigned."
          : hadFavorite ? "your current Favorite color was kept."
          : "an untaken Favorite color was used instead.");
    setStatus(msg, "success");
    return true;
  }
  pasteBtn.addEventListener("click", () => doImport(pasteInput.value));
  pasteCancel.addEventListener("click", () => pasteBox.hidden = true);
  function renderActions() {
    actions.innerHTML = "";
    const unlocked = visibleCats().filter(c => !locks[c.key]);
    const rand = el("button", "dv-action-btn dv-primary"); rand.type = "button";
    rand.innerHTML = "<span>🎲 Randomize</span>";
    const note = el("small", "", unlocked.length
      ? `Rerolls ${unlocked.length} unlocked ${unlocked.length === 1 ? "category" : "categories"}`
      : "All locked — nothing to reroll");
    rand.appendChild(note);
    rand.setAttribute("aria-label", unlocked.length
      ? "Randomize unlocked avatar categories: " + unlocked.map(c => c.label).join(", ")
      : "Randomize: all categories are locked, nothing will change");
    rand.addEventListener("click", () => {
      const next = randomizePlayer(player, locks, taken());
      if (!next) return;
      player = next; render(); emit();
    });
    const exp = el("button", "dv-action-btn"); exp.type = "button";
    exp.innerHTML = "Export"; exp.appendChild(el("small", "", "Copy avatar code"));
    exp.setAttribute("aria-label", "Export: copy avatar code to clipboard");
    exp.addEventListener("click", async () => {
      if (player.favorite === "none") {
        setStatus("Pick a Favorite color first — an avatar with none chosen has no code yet.", "error");
        return;
      }
      const code = encodeAvatar(player);
      codeInput.value = code; codeBox.hidden = false;
      try {
        await navigator.clipboard.writeText(code);
        setStatus("Avatar code copied to clipboard.", "success");
      } catch {
        codeInput.focus(); codeInput.select();
        let ok = false;
        try { ok = document.execCommand("copy"); } catch { /* manual */ }
        setStatus(ok ? "Avatar code copied to clipboard."
          : "Couldn't copy automatically — select and copy the code below.",
          ok ? "success" : "error");
      }
    });
    const imp = el("button", "dv-action-btn"); imp.type = "button";
    imp.innerHTML = "Import"; imp.appendChild(el("small", "", "Read code from clipboard"));
    imp.setAttribute("aria-label", "Import: read avatar code from clipboard");
    imp.addEventListener("click", async () => {
      const showPaste = prefill => {
        pasteBox.hidden = false;
        if (typeof prefill === "string") pasteInput.value = prefill;
        pasteInput.focus();
      };
      if (!navigator.clipboard?.readText) {
        setStatus("Couldn't read the clipboard here — paste the code below instead.", "error");
        showPaste(); return;
      }
      try {
        const text = await navigator.clipboard.readText();
        if (!text?.trim()) {
          setStatus("The clipboard is empty — paste a code below instead.", "error");
          showPaste(); return;
        }
        if (!doImport(text)) showPaste(text.trim());
      } catch {
        setStatus("Couldn't read the clipboard — paste the code below instead.", "error");
        showPaste();
      }
    });
    actions.append(rand, exp, imp);
  }
  nameInput.addEventListener("input", () => {
    player = { ...player, name: nameInput.value.trim() };
    if (codeBox.hidden === false &&
        (player.favorite === "none" || codeInput.value !== encodeAvatar(player)))
      codeBox.hidden = true;
    emit();
  });
  function render() {
    syncAge(); syncGender(); renderTabs(); renderPanel(); renderActions();
    stage.innerHTML = avatarSVG(player, { takenFavorites: taken() });
    if (opts.onPreview) opts.onPreview(stage.querySelector("svg"), { ...player });
  }
  function emit() { if (opts.onChange) opts.onChange({ ...player }); }
  render();
  return {
    getPlayer: () => ({ ...player }),
    setPlayer(next) {
      player = asDraft(cleanAvatar(next, taken()));
      nameInput.value = player.name; render();
    },
    getLocks: () => ({ ...locks }),
    destroy() { container.innerHTML = ""; container.classList.remove("dv-picker"); },
  };
}
