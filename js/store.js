import { createShopStore } from "/js/wix/shop-store.js";
import { addLine, subscribeCart } from "/js/wix/cart-store.js";
import { imgSrc } from "/js/wix/media.js";
import "/js/cart-ui.js";

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

var grid = document.getElementById("shop-grid");
var shop = createShopStore({ syncUrl: false, pageSize: 12 });
var colors = ["#FF7AB8", "#FFE04D", "#8FE3F2", "#FFFFFF"];
var shopState = shop.getState();
var pending = null;

function priceText(p) {
  if (p.fromPrice) return "From " + p.price;
  if (p.maxPrice && p.maxPrice !== p.price) return p.price + " – " + p.maxPrice;
  return p.price;
}

function tile(p, i) {
  var href = "/product.html?slug=" + encodeURIComponent(p.slug);
  var soldOut = p.availability === "OUT_OF_STOCK" && !p.preorder;
  var ribbons = (p.ribbons || []).filter(Boolean);
  var img = p.imageUrl
    ? '<img src="' + esc(imgSrc(p.imageUrl, 640, 480)) + '" alt="' + esc(p.name) + '" loading="lazy">'
    : '<div class="ph" role="img" aria-label="Photo of ' + esc(p.name) + ' coming soon">Photo coming soon</div>';
  var strike = p.compareAtPrice && p.price === p.maxPrice && !p.fromPrice ? '<span class="strike">' + esc(p.compareAtPrice) + '</span>' : "";
  var action;
  if (soldOut) {
    action = '<a class="bag" href="' + href + '">Sold out<span class="price">' + esc(priceText(p)) + '</span></a>';
  } else if (p.quickAddable && !p.hasSubscriptions) {
    action = '<button type="button" class="bag" data-add="' + esc(p.id) + '" data-variant="' + esc(p.minPriceVariantId || "") + '"' +
      (pending === p.id ? " disabled" : "") + '>' + (pending === p.id ? "Adding…" : "Add to cart") + '<span class="price">' + esc(priceText(p)) + '</span></button>';
  } else {
    action = '<a class="bag" href="' + href + '">Choose options<span class="price">' + esc(priceText(p)) + '</span></a>';
  }
  return '<article class="tile" style="background:' + colors[i % colors.length] + '">' +
    '<a class="tile-img" href="' + href + '" tabindex="-1" aria-hidden="true">' + img +
    (ribbons.length ? '<span class="price-tag">' + esc(ribbons.join(" · ")) + '</span>' : "") + '</a>' +
    '<div class="tile-body"><h3 class="sf-h3"><a href="' + href + '">' + esc(p.name) + '</a></h3>' +
    '<p class="sf-mono">' + esc(priceText(p)) + strike + '</p><div class="buy">' + action + '</div></div></article>';
}

function render() {
  var s = shopState;
  if (s.error && !s.products) {
    grid.innerHTML = '<p class="sf-msg">The shop could not load right now.<button type="button" data-retry>Try again</button></p>';
    return;
  }
  if (!s.products) { grid.innerHTML = '<p class="sf-msg">Loading the shop…</p>'; return; }
  if (!s.products.length) { grid.innerHTML = '<p class="sf-msg">New goods are on their way. Check back soon.</p>'; return; }
  grid.innerHTML = s.products.map(tile).join("") +
    (s.hasMore ? '<p class="sf-msg"><button type="button" data-more' + (s.loadingMore ? " disabled" : "") + '>Show more</button></p>' : "");
}

grid.addEventListener("click", function (e) {
  var add = e.target.closest("button[data-add]");
  if (add) { addLine(add.dataset.add, add.dataset.variant || null, 1).catch(function () {}); return; }
  if (e.target.closest("[data-retry]")) { shop.retry(); return; }
  if (e.target.closest("[data-more]")) { shop.loadMore(); }
});

shop.subscribe(function (s) { shopState = s; render(); });
subscribeCart(function (c) {
  var next = c.pendingProductId || null;
  if (next !== pending) { pending = next; render(); }
});
render();
shop.start();