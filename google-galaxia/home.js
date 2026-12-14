const page = location.pathname === "/" ? "home" : location.pathname === "/search" ? "results" : "";

if (page) {
  document.documentElement.setAttribute("data-vivaldi-galaxia", page);
}
