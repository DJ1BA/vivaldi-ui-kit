(() => {
  const forcedColors = matchMedia("(forced-colors: active)");
  if (forcedColors.matches) return;

  // Google uses different wrappers for the collapsed rail across home variants.
  const railSelector = '#sidenav, nav, aside, [role="navigation"]';
  const excluded = 'button, a, [role="button"], dialog, [role="dialog"], [role="menu"], [popover]';
  function isCollapsedRail(element, box) {
    const height = document.documentElement.clientHeight;
    return box.left >= -2 && box.left <= 18 && box.top <= 30 &&
      box.width >= 36 && box.width <= 100 && box.height >= height * 0.8 &&
      !element.closest(excluded);
  }

  function updateRail(element, box = element.getBoundingClientRect()) {
    const collapsed = isCollapsedRail(element, box);
    element.toggleAttribute("data-galaxia-rail", collapsed);
    for (const side of ["before", "after"]) {
      // Only clear decorative layers on the rail, leaving control icons alone.
      const content = collapsed && getComputedStyle(element, "::" + side).content;
      element.toggleAttribute("data-galaxia-rail-" + side, content === '""');
    }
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
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, {once: true});
  } else {
    init();
  }
})();
