import * as PD from "/js/wix/product-detail-store.js";
import { imgSrc } from "/js/wix/media.js";
import "/js/cart-ui.js";

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

var root = document.getElementById("pd");
var slug = new URLSearchParams(location.search).get("slug");
var gallerySel = 0;

function notFound() {
  root.innerHTML = '<p class="pd-msg">This product is not available. <a href="/#shop">Back to the shop</a></p>';
}

function render(s) {
  if (!s.product) {
    if (s.notFound) notFound(); else root.innerHTML = '<p class="pd-msg">Loading…</p>';
    return;
  }
  var p = s.product;
  document.title = p.name + " – Trinket Pockets Beta";

  var focusKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.mod : null;
  var selStart = focusKey && document.activeElement.selectionStart != null ? document.activeElement.selectionStart : null;

  var gallery = (p.gallery || []).filter(Boolean);
  var main = s.imageUrl || gallery[gallerySel] || gallery[0] || "";
  var html = '<div class="pd-grid"><div class="pd-media">';
  html += main
    ? '<img class="pd-main" alt="' + esc(p.name) + '" src="' + esc(imgSrc(main, 900, 900)) + '">'
    : '<div class="ph pd-main" role="img" aria-label="Photo of ' + esc(p.name) + ' coming soon">Photo coming soon</div>';
  if (gallery.length > 1) {
    html += '<div class="pd-thumbs">' + gallery.map(function (u, i) {
      return '<button type="button" data-g="' + i + '" aria-label="Show image ' + (i + 1) + '" aria-pressed="' + (i === gallerySel) + '"><img alt="" src="' + esc(imgSrc(u, 120, 120)) + '"></button>';
    }).join("") + '</div>';
  }
  html += '</div><div class="pd-info">';
  if (p.breadcrumbs && p.breadcrumbs.length) {
    html += '<p class="pd-crumbs"><a href="/">Home</a> / <a href="/#shop">Shop</a> / ' + esc(p.name) + '</p>';
  }
  html += '<h1 class="pd-title">' + esc(p.name) + '</h1>';
  if (p.ribbons && p.ribbons.length) html += '<p class="pd-rib">' + esc(p.ribbons.join(" · ")) + '</p>';
  html += '<p class="pd-price">' + esc(s.price) + (s.compareAtPrice ? ' <span class="strike">' + esc(s.compareAtPrice) + '</span>' : "") + '</p>';
  if (p.descriptionHtml) html += '<div class="pd-desc">' + p.descriptionHtml + '</div>';

  (s.optionGroups || []).forEach(function (g) {
    html += '<fieldset class="pd-opt"><legend>' + esc(g.name) + '</legend>';
    g.choices.forEach(function (c) {
      var off = !c.inStock || !c.exists;
      html += '<button type="button" class="chip' + (g.isColor ? " sw" : "") + '" data-option="' + esc(g.id) + '" data-choice="' + esc(c.choiceId) + '" aria-pressed="' + (c.selected ? "true" : "false") + '"' + (off ? " disabled" : "") + '>' +
        (g.isColor && c.colorCode ? '<i style="background:' + esc(c.colorCode) + '"></i>' : "") + esc(c.name) + '</button>';
    });
    html += '</fieldset>';
  });

  (p.modifiers || []).forEach(function (m) {
    html += '<fieldset class="pd-opt"><legend>' + esc(m.name) + '</legend>';
    if (m.type === "text") {
      html += '<input type="text" class="pd-in" data-mod="' + esc(m.key) + '"' + (m.maxChars ? ' maxlength="' + m.maxChars + '"' : "") + ' value="' + esc((s.modifierValues || {})[m.key] || "") + '" aria-label="' + esc(m.name) + '">';
    } else {
      (m.choices || []).forEach(function (c) {
        html += '<button type="button" class="chip" data-modc="' + esc(m.key) + '" data-modv="' + esc(c.key) + '" aria-pressed="' + (((s.modifierValues || {})[m.key] === c.key) ? "true" : "false") + '">' + esc(c.name) + '</button>';
      });
    }
    html += '</fieldset>';
  });

  if (s.plans && s.plans.length) {
    html += '<fieldset class="pd-opt"><legend>Purchase options</legend>';
    if (p.allowOneTimePurchase && PD.ONE_TIME_PLAN) {
      html += '<button type="button" class="chip" data-plan="' + esc(PD.ONE_TIME_PLAN) + '">One-time purchase</button>';
    }
    s.plans.forEach(function (pl) {
      html += '<button type="button" class="chip" data-plan="' + esc(pl.id) + '" aria-pressed="' + (pl.selected ? "true" : "false") + '">' + esc(pl.name) + (pl.price ? " · " + esc(pl.price) : "") + '</button>';
    });
    html += '</fieldset>';
  }

  html += '<div class="pd-buy"><span class="pd-step"><button type="button" data-step="-1" aria-label="Decrease quantity"' + (s.quantity <= 1 ? " disabled" : "") + '>&minus;</button><span aria-live="polite">' + s.quantity + '</span>' +
    '<button type="button" data-step="1" aria-label="Increase quantity"' + (s.maxQuantity != null && s.quantity >= s.maxQuantity ? " disabled" : "") + '>+</button></span>' +
    '<button type="button" class="pd-add" data-add' + (s.canAdd && !s.adding ? "" : " disabled") + '>' + (s.adding ? "Adding…" : s.isPreorder ? "Pre-order" : "Add to cart") + '</button></div>';
  if (s.isPreorder && s.preorderMessage) html += '<p class="pd-note">' + esc(s.preorderMessage) + '</p>';
  if (s.blockedReason && !s.canAdd) html += '<p class="pd-note">' + esc(s.blockedReason) + '</p>';
  if (s.remaining != null && s.remaining > 0 && s.remaining <= 5) html += '<p class="pd-note">Only ' + s.remaining + ' left.</p>';
  if (s.error) html += '<p class="pd-err" role="alert">' + esc(s.error) + '</p>';
  (p.infoSections || []).forEach(function (i) {
    html += '<details class="pd-info-s"><summary>' + esc(i.title) + '</summary><div>' + i.html + '</div></details>';
  });
  html += '</div></div>';
  root.innerHTML = html;

  if (focusKey) {
    var again = root.querySelector('[data-mod="' + focusKey.replace(/"/g, "") + '"]');
    if (again) { again.focus(); if (selStart != null) again.setSelectionRange(selStart, selStart); }
  }
}

if (!slug) {
  notFound();
} else {
  var store = PD.createProductDetailStore({ slug: slug });
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.g != null) { gallerySel = Number(b.dataset.g); render(store.getState()); return; }
    if (b.dataset.option) store.selectOption(b.dataset.option, b.dataset.choice);
    else if (b.dataset.modc) store.setModifier(b.dataset.modc, b.dataset.modv);
    else if (b.dataset.plan) store.selectPlan(b.dataset.plan);
    else if (b.dataset.step) store.setQuantity(store.getState().quantity + Number(b.dataset.step));
    else if ("add" in b.dataset) store.add().catch(function () {});
  });
  root.addEventListener("input", function (e) {
    var i = e.target.closest("input[data-mod]");
    if (i) store.setModifier(i.dataset.mod, i.value);
  });
  store.subscribe(render);
  render(store.getState());
  store.start();
}