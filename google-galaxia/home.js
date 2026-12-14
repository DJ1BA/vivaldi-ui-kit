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
    const probes = [[24, height / 2], [44, height - 64], [44, 80], [width - 100, height - 30]];
    if (page === "results" && scrollY < 8) {
      for (let y = 8; y <= 185; y += 3) probes.push([width - 100, y]);
    }
    const candidates = new Set(document.querySelectorAll(
      '#gsr > *, #main > *, #cnt > *, nav, aside, footer, [role="navigation"], [role="contentinfo"]'
    ));
    for (const [x, y] of probes) {
      const hit = document.elementsFromPoint(x, y);
      for (const item of hit) {
        for (let node = item; node && node !== document.body && !seen.has(node); node = node.parentElement) {
          seen.add(node);
          candidates.add(node);
        }
      }
    }
    for (const node of candidates) {
      if (node === document.body || node === root) continue;
      if (node.closest(excluded)) continue;
      const box = node.getBoundingClientRect();
      const rail = box.left < 30 && box.width >= 36 && box.width <= 104 && box.height >= height * .75;
      const strip = page === "results" && box.width >= width * .74 && box.height <= 185 && box.top < 185;
      const footer = page === "home" && box.width >= width * .72 && box.height <= 185 && box.bottom >= height - 45;
      if (!rail && !strip && !footer) continue;
      const css = getComputedStyle(node);
      if (css.backgroundImage === "none" && (neutral(css.backgroundColor) || (strip &&
          (css.borderBottomWidth !== "0px" || css.borderTopWidth !== "0px" || css.boxShadow !== "none")))) {
        surfaces.push([node, rail ? "rail" : footer ? "footer" : "strip"]);
      }
      for (const pseudo of ["before", "after"]) {
        const layer = getComputedStyle(node, "::" + pseudo);
        if (layer.content !== '""') continue;
        if (neutral(layer.backgroundColor) || (strip && (layer.borderBottomWidth !== "0px" ||
            layer.borderTopWidth !== "0px" || layer.boxShadow !== "none"))) {
          node.setAttribute("data-gx-chrome-" + pseudo, "");
        }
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
  const normalizeLabel = value => value.trim().replace(/\s+/g, " ");
  const expandLabel = /^(развернуть|показать больше|show more|expand)(\s+(ответ|обзор|ai overview|ai response).*)?$/i;
  const moreLabel = /^(другие изображения|ещ[ёе] картинки|показать вс[её]|more images|show all|see more images)$/i;
  const imageLabel = /^(другие изображения|ещ[ёе] картинки|more images|see more images)$/i;
  function styleActions() {
    const controlSelector = 'button,[role="button"],[aria-expanded="false"],a[aria-label],a[jsaction],div[jsaction][tabindex]';
    const buttons = new Set(document.querySelectorAll(
      controlSelector + ',[data-subtree="mfc"] [jsaction],[aria-label="Развернуть"],[aria-label="Show more"]'
    ));
    // Some search layouts use an unlabeled div as the click target.
    const labels = document.querySelectorAll(
      '[data-subtree="mfc"] span,#search span,#rhs span'
    );
    for (const label of labels) {
      if (label.childElementCount || !label.firstChild || label.firstChild.length > 64) continue;
      const value = normalizeLabel(label.textContent);
      if (!moreLabel.test(value) && !expandLabel.test(value)) continue;
      const control = label.closest(controlSelector + ',div[jsaction],div[data-ved]');
      if (control) buttons.add(control);
      else if (getComputedStyle(label).cursor === "pointer") buttons.add(label);
    }
    for (const button of buttons) {
      if (button.closest(excluded + ",[data-gx-action]") || button.querySelector("[data-gx-action]")) continue;
      const labels = [button.getAttribute("aria-label"), button.textContent]
        .filter(s => s && s.length < 90).map(normalizeLabel);
      const expand = labels.some(s => expandLabel.test(s));
      if (!expand && !labels.some(s => moreLabel.test(s))) continue;
      const box = button.getBoundingClientRect();
      if (box.width < 150 || box.height < 24 || box.height > 82) continue;
      button.dataset.gxAction = labels.some(s => imageLabel.test(s)) ? "images" : "pill";
      if (button.dataset.gxAction === "pill") styleSource(button);
      if (expand && box.width >= 260 && button.getAttribute("aria-expanded") !== "true") {
        blendOverview(button, box);
      }
    }
  }

  function styleFollowUp() {
    const prompts = document.querySelectorAll('textarea,input,[contenteditable="true"],[role="textbox"]');
    for (const prompt of prompts) {
      const label = ["aria-label", "placeholder", "data-placeholder"]
        .map(name => prompt.getAttribute(name) || "").join(" ");
      if (!/задайте вопрос|задать вопрос|ask (?:a question|anything|a follow.up)/i.test(label)) continue;
      const field = prompt.getBoundingClientRect();
      if (field.width < 160 || !field.height) continue;
      for (let node = prompt.parentElement; node && node !== document.body; node = node.parentElement) {
        const box = node.getBoundingClientRect();
        if (box.width > field.width + 260 || box.height > 260) break;
        const css = getComputedStyle(node);
        if (neutral(css.backgroundColor) && parseFloat(css.borderRadius) >= 12) {
          node.dataset.gxComposer = "";
          const wrapper = node.parentElement;
          const bounds = wrapper.getBoundingClientRect();
          if (bounds.width <= box.width + 65 && bounds.height <= box.height + 115 &&
              bounds.height >= box.height) wrapper.dataset.gxComposerWrap = "";
          break;
        }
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
    const mark = (node, attribute) => {
      node.setAttribute(attribute, "");
      clear.push([node, attribute]);
    };
    for (const node of band.querySelectorAll("div,span")) {
      if (button.contains(node)) continue;
      const r = node.getBoundingClientRect();
      if (r.width < box.width - 4 || r.height < 6 || r.height > 235) continue;
      const css = getComputedStyle(node);
      if (neutral(css.backgroundColor) || css.backgroundImage.startsWith("linear-gradient")
          || node.contains(button)) mark(node, "data-gx-clear");
    }
    // Independent overlays can sit alongside the button wrapper or on its ancestors.
    for (let node = band; node && node !== document.body; node = node.parentElement) {
      const rect = node.getBoundingClientRect();
      if (rect.height > 1500 || rect.width > bounds.width + 120 || rect.bottom > box.bottom + 115) break;
      for (const child of node.children) {
        if (child.contains(button) || child.childElementCount || child.textContent.trim()) continue;
        const r = child.getBoundingClientRect();
        if (r.width < box.width - 4 || r.height < 6 || r.height > 235 ||
            r.bottom < box.top - 15 || r.top > box.bottom) continue;
        const css = getComputedStyle(child);
        if (css.backgroundImage.startsWith("linear-gradient") ||
            (css.pointerEvents === "none" && neutral(css.backgroundColor))) mark(child, "data-gx-clear");
      }
      if (node === band) continue;
      for (const pseudo of ["before", "after"]) {
        const layer = getComputedStyle(node, "::" + pseudo);
        if (layer.content !== '""' || layer.position !== "absolute" || parseFloat(layer.bottom) > 85 ||
            parseFloat(layer.height) > 235 || !layer.backgroundImage.startsWith("linear-gradient")) continue;
        mark(node, "data-gx-fade-" + pseudo);
      }
    }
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
      for (const [node, attribute] of clear) node.removeAttribute(attribute);
      delete button.dataset.gxAction;
    });
    watch.observe(band.parentElement, {subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ["hidden", "aria-expanded", "aria-label", "style", "class"]});
  }
  function styleResults() {
    styleActions();
    styleFollowUp();
  }
  function init() {
    findChrome();
    if (page === "home") {
      setTimeout(findChrome, 600);
      return;
    }
    styleResults();
    // Batch late-rendered results. No scrolling handler or continuous polling.
    let pending = false, runs = 0;
    const observer = new MutationObserver(records => {
      if (pending || !records.some(r => r.addedNodes.length)) return;
      pending = true;
      setTimeout(() => {
        pending = false;
        styleResults();
        if (++runs === 5) observer.disconnect();
      }, 240);
    });
    observer.observe(document.body, {subtree: true, childList: true});
    setTimeout(() => { observer.disconnect(); findChrome(); styleResults(); }, 6500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once: true});
  else init();
})();
