/* Vital Pet Store: configuración y comportamiento.
   Para cambiar teléfono, horarios o mensajes, edita solo el bloque CONFIG. */
const CONFIG = {
  whatsapp: "573007181944",
  hours: { // 0 = domingo. Formato 24 h
    1: [9, 20], 2: [9, 20], 3: [9, 20], 4: [9, 20], 5: [9, 20], 6: [9, 14]
  },
  tz: "America/Bogota",
  lat: 6.188240, lng: -75.594724,
  messages: {
    general: "Hola, quisiera información sobre Vital Pet Store.",
    bengal: "Hola, quiero información sobre los gatos Bengal del criadero."
  }
};

const fromSrc = (() => {
  try {
    const s = new URLSearchParams(location.search).get("src");
    const names = { instagram: "Instagram", ig: "Instagram", facebook: "Facebook", fb: "Facebook", tiktok: "TikTok", google: "Google" };
    return s ? (names[s.toLowerCase()] || s) : "";
  } catch (e) { return ""; }
})();

function waLink(msg) {
  const text = fromSrc ? `${msg} (Te escribo desde ${fromSrc})` : msg;
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
}
function wireWhatsApp() {
  document.querySelectorAll("[data-wa]").forEach(a => {
    const key = a.getAttribute("data-wa");
    a.href = waLink(CONFIG.messages[key] || key);
    a.target = "_blank"; a.rel = "noopener";
  });
}

/* Abierto / cerrado según la hora de Colombia */
function bogotaNow() {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: CONFIG.tz, weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
  const get = t => p.find(x => x.type === t).value;
  const day = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[get("weekday")];
  return { day, mins: (+get("hour") % 24) * 60 + +get("minute") };
}
const fmt = h => { const s = h >= 12 ? "pm" : "am"; return `${h % 12 || 12}:00 ${s}`; };
function openStatus() {
  const { day, mins } = bogotaNow();
  const today = CONFIG.hours[day];
  if (today && mins >= today[0] * 60 && mins < today[1] * 60) return { open: true, text: `Abierto ahora · cierra a las ${fmt(today[1])}` };
  for (let i = 0; i < 7; i++) {
    const d = (day + i) % 7, h = CONFIG.hours[d];
    if (!h) continue;
    if (i === 0 && mins < h[0] * 60) return { open: false, text: `Cerrado · abre hoy a las ${fmt(h[0])}` };
    if (i > 0) return { open: false, text: `Cerrado · abre ${i === 1 ? "mañana" : ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"][d]} a las ${fmt(h[0])}` };
  }
  return { open: false, text: "Cerrado" };
}
function paintStatus() {
  const st = openStatus();
  document.querySelectorAll("[data-status]").forEach(el => {
    el.classList.toggle("open", st.open); el.classList.toggle("closed", !st.open);
    const t = el.querySelector(".t"); if (t) t.textContent = st.text;
  });
  const { day } = bogotaNow();
  document.querySelectorAll(".hours tr").forEach(tr => tr.classList.toggle("today", tr.dataset.days && tr.dataset.days.split(",").includes(String(day))));
}

/* Filtros de la tienda */
function wireFilters() {
  const btns = document.querySelectorAll(".fil");
  btns.forEach(b => b.addEventListener("click", () => {
    btns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    const f = b.dataset.f;
    document.querySelectorAll(".prod").forEach(p => { p.hidden = !(f === "todo" || p.dataset.cat === f); });
  }));
}

/* Buscador de concentrado → mensaje de WhatsApp */
function wireFinder() {
  const form = document.getElementById("finder");
  if (!form) return;
  const go = document.getElementById("finder-go");
  const build = () => {
    const v = id => document.getElementById(id).value;
    const msg = `Hola, busco concentrado para ${v("f-pet")} ${v("f-stage")}, gama ${v("f-range")}. ¿Qué opciones tienen y a qué precio?`;
    go.href = waLink(msg); go.target = "_blank"; go.rel = "noopener";
  };
  form.addEventListener("change", build); build();
  form.addEventListener("submit", e => e.preventDefault());
}

/* Compartir */
function wireShare() {
  document.querySelectorAll("[data-share]").forEach(b => b.addEventListener("click", async () => {
    const data = { title: document.title, text: "Vital Pet Store: veterinaria a domicilio, alimento premium y criadero de gatos Bengal.", url: location.href.split("?")[0] };
    try {
      if (navigator.share) { await navigator.share(data); return; }
    } catch (e) { return; }
    try { await navigator.clipboard.writeText(data.url); b.querySelector(".t").textContent = "Enlace copiado"; }
    catch (e) { b.querySelector(".t").textContent = data.url; }
  }));
}

wireWhatsApp(); paintStatus(); wireFilters(); wireFinder(); wireShare();
setInterval(paintStatus, 60000);
