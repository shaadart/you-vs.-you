// Before the first paint: the room and board you chose on this device (Settings → Appearance).
try {
  const d = document.documentElement, t = localStorage.getItem("pco.theme"), b = localStorage.getItem("pco.board");
  if (["light", "dark", "blue", "pink"].includes(t)) d.dataset.theme = t;
  if (b && b !== "paper") d.dataset.board = b;
} catch (e) { /* storage unavailable */ }
