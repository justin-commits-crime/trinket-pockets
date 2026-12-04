import { subscribeCart, setCartOpen, updateLineQuantity, removeCartLine, goToCheckout } from "/js/wix/cart-store.js";
import { imgSrc } from "/js/wix/media.js";

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

var css = `
.cd-back{position:fixed;inset:0;background:rgba(42,31,38,.55);z-index:900}
.cd{position:fixed;top:0;right:0;bottom:0;width:min(420px,100%);background:#FCFBF8;border-left:3px solid #2A1F26;z-index:901;display:flex;flex-direction:column;font-family:Montserrat,Arial,sans-serif;color:#2A1F26}
.cd[hidden],.cd-back[hidden]{display:none}
.cd-head{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:2px solid #2A1F26;background:#FFE04D}
.cd-head h2{margin:0;font-family:Chewy,'Comic Sans MS',cursive;font-weight:400;font-size:36px;line-height:1}
.cd-x{width:44px;height:44px;border:2px solid #2A1F26;background:#fff;color:#2A1F26;font-size:22px;cursor:pointer}
.cd-x:hover{background:#FF7AB8}
.cd-body{flex:1;overflow:auto;padding:8px 20px}
.cd-empty{padding:40px 0;text-align:center;font-family:'Courier Prime','Courier New',monospace;font-size:17px}
.cd-line{display:flex;gap:14px;padding:16px 0;border-bottom:1px solid rgba(42,31,38,.2)}
.cd-thumb{flex:0 0 64px;height:64px;object-fit:cover;background:#FFE3EE;border:1px dashed #E0559A;display:block}
.cd-info{flex:1;min-width:0}
.cd-name{margin:0 0 2px;font-weight:700;font-size:16px}
.cd-meta{margin:0;font-size:13px;opacity:.75}
.cd-note{margin:4px 0 0;font-size:13px;color:#B0174A}
.cd-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}
.cd-step{display:inline-flex;align-items:center;border:2px solid #2A1F26;background:#fff}
.cd-step button{width:36px;height:36px;border:0;background:#fff;color:#2A1F26;font-size:18px;cursor:pointer}
.cd-step button:hover:not([disabled]){background:#FFE04D}
.cd-step button[disabled]{opacity:.4;cursor:default}
.cd-step span{min-width:32px;text-align:center;font-weight:700}
.cd-price{font-family:'Courier Prime','Courier New',monospace;font-size:16px}
.cd-rm{border:0;background:none;color:#2A1F26;text-decoration:underline;font:500 13px Montserrat,Arial,sans-serif;cursor:pointer;padding:6px 0}
.cd-foot{padding:16px 20px 20px;border-top:2px solid #2A1F26;background:#fff}
.cd-tot{display:flex;justify-content:space-between;font-weight:700;font-size:18px;margin-bottom:4px}
.cd-sub{margin:0 0 14px;font-size:13px;opacity:.75}
.cd-err{margin:0 0 10px;color:#B0174A;font-size:14px;font-weight:500}
.cd-go{width:100%;display:block;background:#FF7AB8;color:#2A1F26;border:2.5px solid #2A1F26;box-shadow:5px 5px 0 #2A1F26;padding:14px 18px;font:700 15px Montserrat,Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase;cursor:pointer}
.cd-go:hover:not([disabled]){background:#FFA3CE}
.cd-go[disabled]{opacity:.6;cursor:default}
.cd button:focus-visible{outline:3px solid #2A1F26;outline-offset:2px}
`;
var style = document.createElement("style");
style.textContent = css;
document.head.appendChild(style);

var host = document.createElement("div");
host.innerHTML = '<div class="cd-back" hidden data-cd-close></div>' +
  '<aside class="cd" role="dialog" aria-modal="true" aria-labelledby="cd-title" hidden>' +
  '<div class="cd-head"><h2 id="cd-title">Your cart</h2><button type="button" class="cd-x" data-cd-close aria-label="Close cart">&times;</button></div>' +
  '<div class="cd-body" id="cd-body"></div><div class="cd-foot" id="cd-foot" hidden></div></aside>';
document.body.appendChild(host);
var back = host.querySelector(".cd-back");
var drawer = host.querySelector(".cd");
var body = host.querySelector("#cd-body");
var foot = host.querySelector("#cd-foot");
var closeBtn = host.querySelector(".cd-x");

function descLine(d) {
  if (d == null) return "";
  if (typeof d === "string") return d;
  var n = d.name || d.title || "";
  var v = d.value || d.description || d.color || "";
  return n && v ? n + ": " + v : n || v;
}

var wasOpen = false;
var opener = null;
var latest = null;

function render(s) {
  latest = s;
  var cart = s.cart;
  var count = cart ? cart.itemCount : 0;
  document.querySelectorAll("[data-cart-count]").forEach(function (n) { n.textContent = count ? String(count) : ""; });

  back.hidden = !s.open;
  drawer.hidden = !s.open;
  document.body.style.overflow = s.open ? "hidden" : "";
  if (s.open && !wasOpen) { opener = document.activeElement; closeBtn.focus(); }
  if (!s.open && wasOpen && opener && opener.focus) { opener.focus(); }
  wasOpen = s.open;
  if (!s.open) return;

  var lines = cart ? cart.lines : [];
  if (!lines.length) {
    body.innerHTML = '<p class="cd-empty">Your cart is empty.<br>Little joys are waiting in the shop.</p>';
    foot.hidden = true;
    return;
  }
  var html = "";
  lines.forEach(function (l) {
    var cap = l.availableQuantity != null ? l.availableQuantity : null;
    var details = (l.descriptionLines || []).map(descLine).filter(Boolean).join(" · ");
    html += '<div class="cd-line">' +
      (l.imageUrl ? '<img class="cd-thumb" alt="" src="' + esc(imgSrc(l.imageUrl, 128, 128)) + '">' : '<span class="cd-thumb" aria-hidden="true"></span>') +
      '<div class="cd-info"><p class="cd-name">' + esc(l.productName) + '</p>' +
      (details ? '<p class="cd-meta">' + esc(details) + '</p>' : '') +
      (l.status && l.status !== "IN_STOCK" ? '<p class="cd-note">This item may not be available in the quantity you chose.</p>' : '') +
      '<div class="cd-row"><span class="cd-step">' +
      '<button type="button" data-line="' + esc(l.lineItemId) + '" data-q="' + (l.quantity - 1) + '" aria-label="Decrease quantity"' + (s.busy || l.quantity <= 1 ? " disabled" : "") + '>&minus;</button>' +
      '<span aria-live="polite">' + l.quantity + '</span>' +
      '<button type="button" data-line="' + esc(l.lineItemId) + '" data-q="' + (l.quantity + 1) + '" aria-label="Increase quantity"' + (s.busy || (cap != null && l.quantity >= cap) ? " disabled" : "") + '>+</button></span>' +
      '<span class="cd-price">' + esc(l.linePrice) + '</span></div>' +
      '<button type="button" class="cd-rm" data-rm="' + esc(l.lineItemId) + '"' + (s.busy ? " disabled" : "") + '>Remove</button></div></div>';
  });
  body.innerHTML = html;
  foot.hidden = false;
  foot.innerHTML = (s.error ? '<p class="cd-err" role="alert">' + esc(s.error) + '</p>' : '') +
    '<div class="cd-tot"><span>Subtotal</span><span>' + esc(cart.subtotal) + '</span></div>' +
    '<p class="cd-sub">Shipping and taxes are calculated at checkout.</p>' +
    '<button type="button" class="cd-go" data-go' + (s.busy ? " disabled" : "") + '>Checkout</button>';
}

document.addEventListener("click", function (e) {
  var t = e.target;
  if (t.closest("[data-cart-open]")) { setCartOpen(true); return; }
  if (t.closest("[data-cd-close]")) { setCartOpen(false); return; }
  var step = t.closest("button[data-line]");
  if (step) { updateLineQuantity(step.dataset.line, Number(step.dataset.q)).catch(function () {}); return; }
  var rm = t.closest("button[data-rm]");
  if (rm) { removeCartLine(rm.dataset.rm).catch(function () {}); return; }
  if (t.closest("[data-go]")) { goToCheckout().catch(function () {}); }
});

document.addEventListener("keydown", function (e) {
  if (!latest || !latest.open) return;
  if (e.key === "Escape") { setCartOpen(false); return; }
  if (e.key === "Tab") {
    var f = drawer.querySelectorAll("button:not([disabled])");
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

subscribeCart(render);