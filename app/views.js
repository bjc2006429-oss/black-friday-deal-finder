// views.js — the HTML for one deal row and for the detail panel.
// Kept separate from main.js so the list's markup lives in one place.
// Every string that comes from data.js is escaped before it reaches the page.

export function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function money(n) {
  return "$" + Number(n).toLocaleString("en-US");
}

export function discountOf(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

// One row of the dense list: thumbnail, name, store + category + check time,
// sale price, usual price, discount badge, the honest verdict, and the
// community votes. The whole row is one button: tapping anywhere opens the
// detail panel for that deal.
export function rowHtml(d) {
  const off = discountOf(d);
  const signalClass = d.signal === "All-time low" ? "" : " strong";
  return (
    '<span class="thumb" style="background:' + d.bg + '">' + d.icon + "</span>" +
    '<span class="body">' +
    "<h2>" + esc(d.name) + '<span class="new">NEW</span></h2>' +
    '<span class="byline">at <b>' + esc(d.store) + "</b> · " + esc(d.category) +
    " · checked " + esc(d.checked) + "</span>" +
    '<span class="price-line"><span class="sale">' + money(d.price) + '</span>' +
    '<span class="was">' + money(d.was) + '</span>' +
    '<span class="off">-' + off + "%</span>" +
    '<span class="signal' + signalClass + '">' + esc(d.signal) + "</span></span>" +
    "</span>" +
    '<span class="votes"><b>▲ ' + d.votes + "</b>💬 " + d.comments + "</span>"
  );
}

// The detail panel's body for one deal: price, verdict with its evidence,
// the facts table, the store link, the promo code when one is needed, and
// the source line that says where the price was read. The code is shown both
// as a chip next to the button and as a table row, so it is visible however
// the panel is scrolled.
export function panelHtml(d) {
  const off = discountOf(d);
  const saved = d.was - d.price;
  const verdictClass = d.signal === "All-time low" ? "" : " strong";
  const code = d.code
    ? '<span class="code">Code: ' + esc(d.code) + "</span>"
    : "";
  const codeRow = d.code
    ? "<tr><th>Promo code</th><td><b>" + esc(d.code) + "</b> — enter at checkout</td></tr>"
    : "";
  return (
    '<div class="p-price"><span class="sale">' + money(d.price) + '</span>' +
    '<span class="was">' + money(d.was) + '</span>' +
    '<span class="off" style="background:#d92d20;color:#fff;font-weight:700;font-size:13px;border-radius:999px;padding:3px 9px">-' + off + "%</span></div>" +
    '<div class="verdict' + verdictClass + '"><b>Verdict: ' + esc(d.signal) +
    ".</b> " + esc(d.signalWhy) + "</div>" +
    "<table>" +
    "<tr><th>Store</th><td>" + esc(d.store) + "</td></tr>" +
    "<tr><th>Category</th><td>" + esc(d.category) + "</td></tr>" +
    "<tr><th>You save</th><td>" + money(saved) + " (" + off + "% off the usual price)</td></tr>" +
    "<tr><th>Price checked</th><td>" + esc(d.checked) + " (CST)</td></tr>" +
    codeRow +
    "<tr><th>Community</th><td>▲ " + d.votes + " votes · 💬 " + d.comments + " comments</td></tr>" +
    "</table>" +
    '<a class="btn" href="' + esc(d.url) + '" target="_blank" rel="noopener">See it at ' + esc(d.store) + " →</a>" +
    code +
    '<p class="src">Source: ' + esc(d.source) +
    " Prices can change — confirm on the store page before buying.</p>"
  );
}
