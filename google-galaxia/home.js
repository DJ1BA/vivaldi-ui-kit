(() => {
  const page = location.pathname === "/" ? "home" : location.pathname === "/search" ? "results" : "";
  if (!page || matchMedia("(forced-colors: active)").matches) return;
  const root = document.documentElement;
  root.dataset.vivaldiGalaxia = page;

  // Only inspect surface geometry, styles and control labels.
  const neutral = color => {
    const [r, g, b, a = 1] = color.match(/[\d.]+/g)?.map(Number) || [];
    return a > .3 && Math.max(r, g, b) - Math.min(r, g, b) < 38;
  };
  const excluded = 'dialog,[role="dialog"],[role="menu"],[role="listbox"],[popover],.aajZCb,.RNNXgb';
  function findChrome() {
    const width = root.clientWidth, height = root.clientHeight;
    if (width < 560 || height < 240) return;
    const seen = new Set(), surfaces = [];
    // Sample the gutters, not thousands of results. Ignore floating menus.
    const probes = [[24, height / 2], [44, height - 64]];
    if (page === "results" && scrollY < 8) {
      for (let y = 8; y <= 172; y += 6) probes.push([width - 100, y]);
    }
    for (const [x, y] of probes) {
      for (const node of document.elementsFromPoint(x, y)) {
        if (seen.has(node) || node === document.body || node === root) continue;
        seen.add(node);
        if (!node.matches("div,section,nav,header,aside,main,form") || node.closest(excluded)) continue;
        const box = node.getBoundingClientRect();
        const rail = box.left < 12 && box.width >= 40 && box.width <= 100 && box.height >= height * .78;
        const strip = box.width >= width * .74 && box.height <= 185 && box.top < 172;
        if (!rail && !strip) continue;
        const css = getComputedStyle(node);
        if (css.backgroundImage !== "none" || !neutral(css.backgroundColor)) continue;
        surfaces.push([node, rail ? "rail" : "strip"]);
      }
    }
    for (const [node, type] of surfaces) node.dataset.gxChrome = type;
  }
  function styleSource(button) {
    for (let card = button.parentElement; card && card !== document.body; card = card.parentElement) {
      const box = card.getBoundingClientRect();
      if (box.width > 540 || box.height > 820) break;
      if (box.width < 225 || box.height < 90) continue;
      const style = getComputedStyle(card);
      if (neutral(style.backgroundColor) && style.backgroundImage === "none" && parseFloat(style.borderRadius) >= 8) {
        card.dataset.gxSource = "";
        break;
      }
    }
  }
  const expandLabel = /^(развернуть|показать больше|show more|expand)(\s+(ответ|обзор|ai overview|ai response).*)?$/i;
  const moreLabel = /^(другие изображения|ещ[ёе] картинки|показать вс[её]|more images|show all|see more images)$/i;
  function styleActions() {
    const buttons = document.querySelectorAll(
      'button,[role="button"],[aria-expanded="false"],a[aria-label],a[jsaction],div[jsaction][tabindex],' +
      '[data-subtree="mfc"] [jsaction], [aria-label="Развернуть"], [aria-label="Show more"]'
    );
    for (const button of buttons) {
      if (button.closest(excluded + ",[data-gx-action]")) continue;
      const labels = [button.getAttribute("aria-label"), button.textContent]
        .filter(s => s && s.length < 90).map(s => s.trim().replace(/\s+/g, " "));
      const expand = labels.some(s => expandLabel.test(s));
      if (!expand && !labels.some(s => moreLabel.test(s))) continue;
      const box = button.getBoundingClientRect();
      if (box.width < 150 || box.height < 24 || box.height > 82) continue;
      button.dataset.gxAction = "pill";
      if (!expand) styleSource(button);
      if (expand && box.width >= 260 && button.getAttribute("aria-expanded") !== "true") {
        blendOverview(button, box);
      }
    }
  }

  // The collapsed answer extends under the control. Repaint the same fixed
  // wallpaper and tint behind it, fading just the paint layer, never the button.
  function blendOverview(button, box) {
    let band;
    for (let el = button.parentElement; el && el !== document.body; el = el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.height > 235) break;
      if (r.width >= box.width - 1 && r.bottom >= box.bottom - 1 && r.bottom <= box.bottom + 58) {
        if (getComputedStyle(el).position === "absolute" || r.width > box.width + 90 || r.top < box.top - 24) band = el;
      }
    }
    if (!band || band.hasAttribute("data-gx-band") || band.closest('header,nav,footer')) return;
    const bounds = band.getBoundingClientRect();
    if (bounds.width < box.width + 90 && !button.closest('[data-subtree="mfc"],[data-attrid*="ai_overview"],.hdzaWe')
        && getComputedStyle(band).position !== "absolute") return;
    const clear = [];
    for (const node of band.querySelectorAll("div,span")) {
      if (button.contains(node)) continue;
      const r = node.getBoundingClientRect();
      if (r.width < box.width - 4 || r.height < 6 || r.height > 235) continue;
      const css = getComputedStyle(node);
      if (neutral(css.backgroundColor) || css.backgroundImage.startsWith("linear-gradient")
          || node.contains(button)) clear.push(node);
    }
    // Some layouts put the fade just before the button wrapper.
    const previous = band.previousElementSibling;
    if (previous && !previous.childElementCount && !previous.textContent.trim()
        && getComputedStyle(previous).backgroundImage.startsWith("linear-gradient")
        && previous.getBoundingClientRect().height <= 170) clear.push(previous);
    for (const node of clear) node.dataset.gxClear = "";
    band.style.setProperty("--gx-offset", Math.round(box.top - bounds.top) + "px");
    if (getComputedStyle(band).position === "static") band.dataset.gxStatic = "";
    band.dataset.gxBand = "";
    button.dataset.gxAction = "expand";

    // Stop painting the instant Google expands or replaces the answer.
    const watch = new MutationObserver(() => {
      if (band.contains(button) && button.getAttribute("aria-expanded") !== "true"
          && button.getClientRects().length && !/свернуть|show less|collapse/i.test(button.textContent + button.ariaLabel)) return;
      watch.disconnect();
      delete band.dataset.gxBand;
      delete band.dataset.gxStatic;
      band.style.removeProperty("--gx-offset");
      for (const node of clear) delete node.dataset.gxClear;
      delete button.dataset.gxAction;
    });
    watch.observe(band, {subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ["hidden", "aria-expanded", "aria-label", "style", "class"]});
  }
  function init() {
    findChrome();
    if (page !== "results") return;
    styleActions();
    // Batch late-rendered results. No scrolling handler or continuous polling.
    let pending = false, runs = 0;
    const observer = new MutationObserver(records => {
      if (pending || !records.some(r => r.addedNodes.length)) return;
      pending = true;
      setTimeout(() => {
        pending = false;
        styleActions();
        if (++runs === 5) observer.disconnect();
      }, 240);
    });
    observer.observe(document.body, {subtree: true, childList: true});
    setTimeout(() => { observer.disconnect(); findChrome(); styleActions(); }, 6500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once: true});
  else init();
})();
