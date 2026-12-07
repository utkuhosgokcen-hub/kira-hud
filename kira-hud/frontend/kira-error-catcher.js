// KIRA global error catcher — plain JS, loaded before the React bundle so it also
// catches errors that happen before/without React (module load failures, async errors).
// Shows every window error / unhandled promise rejection with its stack in a visible box.
(function () {
  var IGNORE = [/ResizeObserver loop/i];
  var box = null;
  var listEl = null;
  var count = 0;

  function ensureBox() {
    if (box && document.body.contains(box)) return;
    box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.setAttribute("data-testid", "global-error-box");
    box.style.cssText =
      "position:fixed;left:12px;right:12px;top:12px;z-index:2147483646;max-width:760px;margin:0 auto;" +
      "max-height:60vh;overflow:auto;background:rgba(40,8,20,0.94);color:#fde2e7;border:1px solid rgba(244,63,94,0.5);" +
      "border-radius:14px;padding:14px 16px;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;" +
      "box-shadow:0 0 40px rgba(244,63,94,0.2);backdrop-filter:blur(8px)";
    var head = document.createElement("div");
    head.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px";
    var title = document.createElement("strong");
    title.setAttribute("data-testid", "global-error-title");
    title.style.cssText = "letter-spacing:.12em;text-transform:uppercase;font-size:11px;color:#fda4af";
    title.textContent = "KIRA · yakalanan hata";
    var close = document.createElement("button");
    close.type = "button";
    close.setAttribute("data-testid", "global-error-close");
    close.textContent = "Kapat";
    close.style.cssText =
      "background:transparent;color:#fde2e7;border:1px solid rgba(253,164,175,0.5);border-radius:8px;padding:2px 10px;cursor:pointer;font:inherit";
    close.onclick = function () {
      if (box) box.remove();
      box = null;
      count = 0;
    };
    head.appendChild(title);
    head.appendChild(close);
    listEl = document.createElement("div");
    box.appendChild(head);
    box.appendChild(listEl);
    (document.body || document.documentElement).appendChild(box);
  }

  function show(kind, message, stack) {
    message = String(message || "Bilinmeyen hata");
    for (var i = 0; i < IGNORE.length; i++) if (IGNORE[i].test(message)) return;
    var render = function () {
      ensureBox();
      count += 1;
      if (count > 20) return;
      var item = document.createElement("div");
      item.setAttribute("data-testid", "global-error-item");
      item.style.cssText = "border-top:1px solid rgba(253,164,175,0.2);padding-top:8px;margin-top:8px";
      var msg = document.createElement("div");
      msg.setAttribute("data-testid", "global-error-message");
      msg.style.cssText = "color:#fff;white-space:pre-wrap;word-break:break-word";
      msg.textContent = "[" + kind + "] " + message;
      item.appendChild(msg);
      if (stack) {
        var pre = document.createElement("pre");
        pre.setAttribute("data-testid", "global-error-stack");
        pre.style.cssText = "margin:6px 0 0;white-space:pre-wrap;word-break:break-word;color:#cbd5e1;font-size:11px";
        pre.textContent = String(stack);
        item.appendChild(pre);
      }
      listEl.appendChild(item);
    };
    if (document.body) render();
    else document.addEventListener("DOMContentLoaded", render, { once: true });
  }

  window.addEventListener("error", function (ev) {
    var err = ev.error;
    var where = ev.filename ? " (" + ev.filename + ":" + ev.lineno + ":" + ev.colno + ")" : "";
    show("window.onerror", (err && err.message) || (ev.message || "") + where, err && err.stack);
  });

  window.addEventListener("unhandledrejection", function (ev) {
    var r = ev.reason;
    var message = r && r.message ? r.message : typeof r === "string" ? r : (function () {
      try { return JSON.stringify(r); } catch (e) { return String(r); }
    })();
    show("unhandledrejection", message, r && r.stack);
  });

  window.__kiraShowError = show;
})();
