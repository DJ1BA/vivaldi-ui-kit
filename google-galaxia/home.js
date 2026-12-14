(() => {
  const forcedColors = matchMedia("(forced-colors: active)");
  if (forcedColors.matches) return;

  // Google uses different wrappers for the collapsed rail across home variants.
  const railSelector = '#sidenav, nav, aside, [role="navigation"]';
  const excluded = 'button, a, [role="button"], dialog, [role="dialog"], [role="menu"], [popover]';
  const settingsLabel = /^(settings|настройки)$/i;

  function markSettings(rail) {
    for (const control of rail.querySelectorAll('button, a, [role="button"], [tabindex]')) {
      // Some variants put the label on the icon or in a separate tooltip.
      const icon = control.querySelector('svg[aria-label], svg title, [data-tooltip]');
      const labelIds = [control.getAttribute("aria-labelledby"), control.getAttribute("aria-describedby")];
      const labels = [
        control.textContent,
        icon?.getAttribute("aria-label"),
        icon?.getAttribute("data-tooltip"),
        icon?.localName === "title" ? icon.textContent : null,
        ...labelIds.flatMap(ids => (ids || "").split(/\s+/).filter(Boolean)
          .map(id => document.getElementById(id)?.textContent))
      ];
      if (labels.some(label => label && settingsLabel.test(label.trim()))) {
        control.setAttribute("data-galaxia-settings", "");
      }
    }
  }
  function isCollapsedRail(element, box) {
    const height = document.documentElement.clientHeight;
    return box.left >= -2 && box.left <= 18 && box.top <= 30 &&
      box.width >= 36 && box.width <= 100 && box.height >= height * 0.8 &&
      !element.closest(excluded);
  }

  function updateRail(element, box = element.getBoundingClientRect()) {
    element.toggleAttribute("data-galaxia-rail", isCollapsedRail(element, box));
  }

  const observed = new WeakSet();
  const observer = new ResizeObserver(entries => {
    for (const {target} of entries) updateRail(target);
  });

  function findRail() {
    const {clientWidth: width, clientHeight: height} = document.documentElement;
    if (width < 240 || height < 240) return;

    // Sample the left margin, plus known containers and their direct layers.
    const candidates = new Set(document.querySelectorAll(railSelector));
    const visited = new Set();
    function collectAncestors(element) {
      for (let node = element; node && node !== document.body; node = node.parentElement) {
        if (visited.has(node)) break;
        visited.add(node);
        candidates.add(node);
      }
    }

    for (const candidate of candidates) collectAncestors(candidate);
    for (const [x, y] of [[22, 42], [30, height / 2], [52, height - 38]]) {
      for (const hit of document.elementsFromPoint(x, y)) collectAncestors(hit);
    }

    const containers = [document.body, ...candidates];
    for (const container of containers) {
      if (container === document.documentElement || container.closest(excluded)) continue;
      for (const child of container.children) {
        if (child.matches('div, nav, aside, section, [role="navigation"]')) candidates.add(child);
      }
    }

    for (const candidate of candidates) {
      const box = candidate.getBoundingClientRect();
      if (!isCollapsedRail(candidate, box)) continue;
      markSettings(candidate);
      updateRail(candidate, box);
      if (!observed.has(candidate)) {
        observed.add(candidate);
        observer.observe(candidate);
      }
    }
  }

  function init() {
    findRail();
    // Pick up markup inserted shortly after the initial render.
    setTimeout(findRail, 650);

    // Hover can reveal a separate background layer without resizing the rail.
    // Only rescan on pointer entry near the rail and batch related events.
    let hoverFrame = 0;
    let hoverTimer = 0;
    document.addEventListener("pointerover", event => {
      if (event.pointerType === "touch" || event.clientX > 105) return;
      if (!hoverFrame) {
        hoverFrame = requestAnimationFrame(() => {
          hoverFrame = 0;
          findRail();
        });
      }
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(findRail, 250);
    }, {capture: true, passive: true});
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, {once: true});
  } else {
    init();
  }
})();
