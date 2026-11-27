// main.js — the deal finder's interaction layer: search as you type, category
// chips, a custom store dropdown and a custom sort dropdown (both become a
// bottom sheet on phones), and the detail panel. One panel element is reused
// for every deal, and every open resets its scroll to the top.
//
// window.__shotReady is false while the list renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals, categories } from "./data.js";
import { rowHtml, panelHtml, discountOf } from "./views.js";

const state = { cat: "All", store: "", sort: "off", q: "" };
const grid = document.getElementById("grid");
const emptyEl = document.getElementById("empty");
const statCount = document.getElementById("statCount");
const panel = document.getElementById("panel");
const overlay = document.getElementById("overlay");
const pBody = document.getElementById("pBody");
const pTitle = document.getElementById("pTitle");

function filtered() {
  const list = deals.filter(function (d) {
    if (state.cat !== "All" && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (state.q) {
      const hay = (d.name + " " + d.store + " " + d.category).toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
    }
    return true;
  });
  if (state.sort === "off") list.sort((a, b) => discountOf(b) - discountOf(a));
  if (state.sort === "priceAsc") list.sort((a, b) => a.price - b.price);
  if (state.sort === "priceDesc") list.sort((a, b) => b.price - a.price);
  if (state.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function renderCats() {
  const box = document.getElementById("cats");
  box.innerHTML = "";
  categories.forEach(function (c) {
    const b = document.createElement("button");
    b.className = "chip";
    b.type = "button";
    b.textContent = c;
    b.setAttribute("aria-pressed", state.cat === c ? "true" : "false");
    b.addEventListener("click", function () {
      state.cat = c;
      renderCats();
      render();
    });
    box.appendChild(b);
  });
}

function buildStoreOptions() {
  const optsEl = document.getElementById("storeOpts");
  optsEl.innerHTML = "";
  const stores = [""];
  deals.forEach(function (d) {
    if (stores.indexOf(d.store) === -1) stores.push(d.store);
  });
  stores.sort((a, b) => (a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)));
  stores.forEach(function (s) {
    const o = document.createElement("button");
    o.className = "dd-opt";
    o.type = "button";
    o.setAttribute("role", "option");
    o.setAttribute("data-value", s);
    o.setAttribute("aria-selected", s === state.store ? "true" : "false");
    o.textContent = s === "" ? "All stores" : s;
    const tick = document.createElement("span");
    tick.className = "tick";
    tick.textContent = "✓";
    o.appendChild(tick);
    optsEl.appendChild(o);
  });
}

function render() {
  window.__shotReady = false;
  const list = filtered();
  grid.innerHTML = "";
  statCount.textContent = list.length;
  emptyEl.hidden = list.length > 0;
  list.forEach(function (d) {
    const li = document.createElement("li");
    const row = document.createElement("button");
    row.className = "row";
    row.type = "button";
    row.setAttribute("aria-label", d.name + ", " + d.store + ", on sale");
    row.innerHTML = rowHtml(d);
    row.addEventListener("click", function () {
      openPanel(d);
    });
    li.appendChild(row);
    grid.appendChild(li);
  });
  window.__shotReady = true;
}

// One shared panel for every deal. It always opens at the top:
// pBody.scrollTop = 0 on every open, and the panel never jump-scrolls to a
// highlighted row (that is what caused the shared-scroll bug).
// Opening a deal also sets the hash (#/deal/<id>) so a deal links directly;
// closing clears it again. Both use replaceState so the page never scrolls.
function openPanel(d) {
  pTitle.textContent = d.name;
  pBody.innerHTML = panelHtml(d);
  pBody.scrollTop = 0;
  panel.classList.add("open");
  overlay.classList.add("open");
  try {
    history.replaceState(null, "", "#/deal/" + encodeURIComponent(d.id));
  } catch (e) { /* file:// or old browsers: the panel still works */ }
}

function closePanel() {
  panel.classList.remove("open");
  overlay.classList.remove("open");
  try {
    history.replaceState(null, "", location.pathname + location.search);
  } catch (e) { /* file:// or old browsers: the panel still closes */ }
}

// Deep links: ?q=, ?cat=, ?store= and ?sort= pre-fill the finder's state, so
// a filtered view is shareable, and #/deal/<id> opens that deal's panel.
function readUrlState() {
  try {
    const params = new URLSearchParams(location.search);
    const q = params.get("q");
    if (q) {
      state.q = q;
      document.getElementById("q").value = q;
    }
    const cat = params.get("cat");
    if (cat && categories.indexOf(cat) !== -1) state.cat = cat;
    const store = params.get("store");
    if (store && deals.some((d) => d.store === store)) state.store = store;
    const sort = params.get("sort");
    if (sort === "off" || sort === "priceAsc" || sort === "priceDesc" || sort === "name") state.sort = sort;
  } catch (e) { /* a bad URL never breaks the list */ }
}

function openFromHash() {
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (!match) return;
  const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
  if (found) openPanel(found);
}

// ---- Custom dropdowns (Dropdown Menu) ----
const ddBackdrop = document.getElementById("ddBackdrop");

// Close with a little animation instead of vanishing instantly: on phones
// the sheet slides down (.3s smooth ease-out) and the backdrop fades with
// it; on desktop the dropdown fades (.18s). immediate=true hides at once —
// the swipe gesture already played its own slide-down. The backdrop is only
// taken away when no dropdown is open anymore, so switching straight from
// one dropdown to another keeps it.
function closeAllDd(immediate) {
  const openDds = document.querySelectorAll('.dd[data-open="true"]');
  if (openDds.length === 0) return;
  const isSheet = window.innerWidth <= 560;
  const hide = () => {
    openDds.forEach(function (d) {
      const panelEl = d.querySelector(".dd-panel");
      d.setAttribute("data-open", "false");
      d.querySelector(".dd-btn").setAttribute("aria-expanded", "false");
      panelEl.style.transition = "";
      panelEl.style.transform = "";
      panelEl.style.opacity = "";
    });
    if (document.querySelectorAll('.dd[data-open="true"]').length === 0) {
      ddBackdrop.classList.remove("open");
      ddBackdrop.style.opacity = "";
      ddBackdrop.style.transition = "";
    }
  };
  if (immediate) {
    hide();
    return;
  }
  if (isSheet) {
    openDds.forEach(function (d) {
      const panelEl = d.querySelector(".dd-panel");
      panelEl.style.transition = "transform .28s cubic-bezier(.22,1,.36,1), opacity .28s ease";
      panelEl.style.transform = "translateY(20px) scale(.94)";
      panelEl.style.opacity = "0";
    });
    ddBackdrop.style.transition = "opacity .28s ease";
    ddBackdrop.style.opacity = "0";
    setTimeout(hide, 280);
  } else {
    openDds.forEach(function (d) {
      const panelEl = d.querySelector(".dd-panel");
      panelEl.style.transition = "transform .18s ease, opacity .18s ease";
      panelEl.style.opacity = "0";
      panelEl.style.transform = "translateY(-4px) scale(.97)";
    });
    ddBackdrop.style.transition = "opacity .18s ease";
    ddBackdrop.style.opacity = "0";
    setTimeout(hide, 180);
  }
}

document.querySelectorAll(".dd").forEach(function (dd) {
  const btn = dd.querySelector(".dd-btn");
  const label = dd.querySelector(".dd-label");
  const panelEl = dd.querySelector(".dd-panel");

  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    const wasOpen = dd.getAttribute("data-open") === "true";
    closeAllDd();
    if (!wasOpen) {
      dd.setAttribute("data-open", "true");
      btn.setAttribute("aria-expanded", "true");
      ddBackdrop.classList.add("open");
    }
  });

  // Event delegation: the store options are built by JS (buildStoreOptions),
  // so the click listener sits on the panel, not on each option.
  panelEl.addEventListener("click", function (e) {
    const opt = e.target.closest(".dd-opt");
    if (!opt) return;
    dd.querySelectorAll(".dd-opt").forEach(function (o) {
      o.setAttribute("aria-selected", "false");
    });
    opt.setAttribute("aria-selected", "true");
    label.textContent = opt.textContent.replace("✓", "").trim();
    const val = opt.getAttribute("data-value");
    if (dd.id === "storeDd") {
      state.store = val;
      buildStoreOptions();
    }
    if (dd.id === "sortDd") state.sort = val;
    closeAllDd();
    render();
  });

  // The X button in the bottom sheet's header.
  const sheetX = dd.querySelector(".dd-sheet-x");
  if (sheetX) {
    sheetX.addEventListener("click", function (e) {
      e.stopPropagation();
      closeAllDd();
    });
  }

  // Swipe down to close (bottom sheet gesture): phones only, drag from the
  // top area (handle + header). Past 90px or a fast flick dismisses it,
  // otherwise it springs back. The options area still scrolls normally.
  const sheetTop = dd.querySelector(".dd-sheet-top");
  if (sheetTop) {
    let startY = 0;
    let dy = 0;
    let dragging = false;
    let startT = 0;
    const isSheet = () => window.innerWidth <= 560;
    const resetSheet = () => {
      panelEl.style.transition = "";
      panelEl.style.transform = "";
      panelEl.style.opacity = "";
      ddBackdrop.style.opacity = "";
      ddBackdrop.style.transition = "";
    };
    sheetTop.addEventListener(
      "touchstart",
      function (e) {
        if (!isSheet() || dd.getAttribute("data-open") !== "true") return;
        if (e.target.closest(".dd-sheet-x")) return;
        dragging = true;
        startY = e.touches[0].clientY;
        dy = 0;
        startT = Date.now();
        panelEl.style.transition = "none";
      },
      { passive: true },
    );
    sheetTop.addEventListener(
      "touchmove",
      function (e) {
        if (!dragging) return;
        dy = e.touches[0].clientY - startY;
        if (dy > 0) {
          panelEl.style.transform = "translateY(" + dy + "px)";
          ddBackdrop.style.opacity = String(Math.max(0, 1 - dy / 320));
        }
      },
      { passive: true },
    );
    sheetTop.addEventListener("touchend", function () {
      if (!dragging) return;
      dragging = false;
      const velocity = dy / Math.max(1, Date.now() - startT);
      // Dismiss: past 90px, or past 40px with a fast flick (>1px/ms).
      // The 40px floor avoids false flicks when events fire in the same
      // millisecond and the speed reads artificially high.
      if (dy > 90 || (dy > 40 && velocity > 1.0)) {
        // Slide down while shrinking + fading, like an app returning home.
        panelEl.style.transition = "transform .3s cubic-bezier(.22,1,.36,1), opacity .3s ease";
        panelEl.style.transform = "translateY(100%) scale(.94)";
        panelEl.style.opacity = "0";
        ddBackdrop.style.transition = "opacity .3s ease";
        ddBackdrop.style.opacity = "0";
        setTimeout(function () {
          closeAllDd(true);
        }, 300);
      } else {
        panelEl.style.transition = "transform .3s cubic-bezier(.22,1,.36,1)";
        panelEl.style.transform = "translateY(0)";
        ddBackdrop.style.opacity = "";
        setTimeout(resetSheet, 300);
      }
    });
  }
});

ddBackdrop.addEventListener("click", closeAllDd);
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    closeAllDd();
    closePanel();
  }
});

// Keep the dropdown buttons and their selected options in step with state
// (matters when the state came from the URL, not from a click).
function syncLabels() {
  const storeDd = document.getElementById("storeDd");
  const storeLabel = storeDd.querySelector(".dd-label");
  storeLabel.textContent = state.store === "" ? "All stores" : state.store;
  storeDd.querySelectorAll(".dd-opt").forEach(function (o) {
    o.setAttribute("aria-selected", o.getAttribute("data-value") === state.store ? "true" : "false");
  });
  const sortNames = { off: "Most discounted", priceAsc: "Lowest price", priceDesc: "Highest price", name: "Name A–Z" };
  const sortDd = document.getElementById("sortDd");
  sortDd.querySelector(".dd-label").textContent = sortNames[state.sort] || "Most discounted";
  sortDd.querySelectorAll(".dd-opt").forEach(function (o) {
    o.setAttribute("aria-selected", o.getAttribute("data-value") === state.sort ? "true" : "false");
  });
}

document.getElementById("q").addEventListener("input", function (e) {
  state.q = e.target.value.trim();
  render();
});
document.getElementById("pClose").addEventListener("click", closePanel);
overlay.addEventListener("click", closePanel);

readUrlState();
renderCats();
buildStoreOptions();
syncLabels();
render();
openFromHash();
