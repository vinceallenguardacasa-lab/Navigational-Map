/* =========================================================
   Arellano University – Juan Sumulong Campus
   To fill in a building's page, put HTML in its `content` field.
   ========================================================= */
const BUILDINGS = [
  { id: "au-gym",       name: "AU Gym",                 lines: ["AU GYM"],                          p: "388,197 775,147 820,258 760,300 645,347 432,345", c: [604, 243], content: "" },
  { id: "canteen-1",    name: "Canteen 1",              lines: ["CANTEEN 1"],                       p: "740,355 822,253 915,288 840,392",         c: [825, 322], content: "" },
  { id: "athletic-dorm-2", name: "Athletic Dorm 2",     lines: ["ATHLETIC", "DORM 2"],              p: "845,340 978,340 978,405 845,405",         c: [911, 374], content: "" },
  { id: "annex",        name: "Annex Building",         lines: ["ANNEX", "BUILDING"],                     p: "342,348 645,348 645,413 342,413",         c: [484, 380],
    route: [   // pathway(s) from the flagpole to this building, map coords (1536x1024); the flagpole start point is added automatically
      [[556,655],[503,647],[507,616],[508,556],[508,523],[445,522],[411,526],[342,525],[318,523],[320,479],[322,428],[324,402],[332,390]],                                       // west side
      [[556,655],[503,647],[507,616],[508,556],[601,553],[616,535],[693,534],[692,496],[681,462],[681,439],[690,394],[689,385],[670,380],[642,377]],                        // around Plaridel Hall
    ],
    viewer: { building: "Building.png?v=10", floors: "Floor.png?v=10" } },
  { id: "plaridel",     name: "Plaridel Hall",          lines: ["PLARIDEL", "HALL"],                p: "590,408 748,408 748,525 590,525",         c: [669, 460], content: "" },
  { id: "marcelo",      name: "Marcelo Building",       lines: ["MARCELO", "BUILDING"],             p: "242,372 345,372 345,640 242,640",         c: [293, 503], content: "" },
  { id: "dorm-1",       name: "Dorm 1",                 lines: ["DORM 1"],                          p: "998,420 1078,422 1105,468 1160,468 1163,552 985,550", c: [1077, 520], content: "" },
  { id: "plaza",        name: "Plaza / Parking",        lines: ["PLAZA /", "PARKING"],              p: "530,562 850,562 850,640 530,640",         c: [690, 586], content: "", ghost: true },
  { id: "j-lebron",     name: "J. Lebron Building",     lines: ["J. LEBRON", "BUILDING"],           p: "955,602 1088,602 1088,705 980,705",       c: [1019, 638], content: "" },
  { id: "general-services", name: "General Services Building", lines: ["GENERAL", "SERVICES", "BUILDING"], p: "1108,605 1238,600 1255,768 1105,725", c: [1180, 641], content: "" },
  { id: "kitchen",      name: "Kitchen",                lines: ["KITCHEN"],                         p: "960,718 1090,735 1090,776 985,776",       c: [1036, 751], content: "" },
  { id: "paulino-cayco", name: "Paulino Cayco Hall",    lines: ["PAULINO CAYCO HALL"],              p: "640,688 955,688 955,754 640,754",         c: [793, 721], content: "" },
  { id: "botanical",    name: "Botanical Garden",       lines: ["BOTANICAL", "GARDEN"],             p: "748,765 818,765 818,795 748,795",         c: [779, 779], content: "", small: true },
  { id: "canteen-2",    name: "Canteen 2",              lines: ["CANTEEN 2"],                       p: "818,762 955,762 955,798 818,798",         c: [886, 776], content: "" },
  { id: "rizal",        name: "Rizal Hall",             lines: ["RIZAL HALL"],                      p: "506,827 540,819.5 580,809.5 620,800.5 660,792.5 700,786 737,782 740.5,799 760,799.8 800,797 840,796.2 880,796.8 920,799 960,803 1000.7,810 988,830 975,850 962,870 953,882 940,878.5 920,876.8 880,874 840,872.8 800,873.5 760,876.5 720,880.3 680,886 640,893 600,901.8 560,911.8 540,917.8 520.5,923 518.8,918 514.8,906 511.2,894 509.2,888 505.8,876 503.8,870 499.8,858 498.2,852 496.2,846 511,841", c: [750, 845], content: "" },
  { id: "florentino",   name: "Florentino Cayco Jr Hall", lines: ["FLORENTINO", "CAYCO JR HALL"],   p: "192,642 412,616 490,832 275,868",         c: [333, 733], content: "" },
];

const NS = "http://www.w3.org/2000/svg";
const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};

const map = $("#map"), gB = $("#buildings"), gFx = $("#fx");
const overlay = $("#overlay"), sections = $("#sections");
const FULL = [0, 0, 1536, 1024];
let current = null, anim = null, openTimer = 0;

/* ---------- Building viewer: exterior -> floor plans -> zoomed floor ----------
   Add  viewer: { building: "x.png", floors: "y.png" }  to any building.
   Stages: "building" (exterior) -> "floors" (all plans) -> "zoom" (one floor, large). */
const BUILDING_H = [.25, .25, .25, .25];                       // exterior is cut into 4 bands that fly apart
const FLOOR_H = [.1465, .1935, .1923, .1924, .2753];           // Floor.png: header + 4 floors (fractions of height)
const FLOOR_SPOTS = [                                          // [name, top %, height %] of each floor on Floor.png
  ["Fourth floor", 14.2, 19.7], ["Third floor", 33.9, 19.2],
  ["Second floor", 53.1, 19.2], ["Ground floor", 72.4, 21.6],
];
const FLOOR_ROOMS = [                                          // shown under the zoomed plan (edit freely)
  ["Annex NB XI", "Computer Lab 2", "Computer Lab 1", "CR Male"],
  ["Annex NB X", "Annex NB IX", "Annex NB VIII", "Annex NB VII", "CR Male"],
  ["Annex NB VI", "Annex NB V", "Annex NB IV", "Annex NB III", "CR Female"],
  ["VP Marketing", "Annex NB Prep", "Annex NB II Science Lab", "Annex NB I Elementary Library", "CR Male", "Storage"],
];
const PLAN_X = .02, PLAN_W = .73, IMG_AR = 1.5;                // horizontal span of a floor plan on Floor.png

const NOTES = { building: "", floors: "Click a floor to zoom in", zoom: "" };

function sliceHTML(img, heights, cls) {
  let top = 0;
  return heights.map((h, n) => {
    const html = `<i class="${cls}" style="--n:${n};top:${top * 100}%;height:calc(${h * 100}% + 1px);` +
      `background-image:url('${img}');background-size:100cqw 100cqh;background-position:0 calc(${-top} * 100cqh)"></i>`;
    top += h;
    return html;
  }).join("");
}

function viewerHTML(v) {
  const spots = FLOOR_SPOTS.map(([n, t, h], i) =>
    `<button type="button" class="fh" data-i="${i}" style="top:${t}%;height:${h}%" aria-label="Zoom in on the ${n}" aria-pressed="false">` +
    `<svg class="march" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="100" pathLength="1"/></svg></button>`).join("");
  const layers = FLOOR_SPOTS.map(([n, t, h], i) => {
    const T = t / 100, H = h / 100;
    return `<div class="zf" role="img" aria-label="${n} plan" style="--i:${i};aspect-ratio:${(PLAN_W * IMG_AR / H).toFixed(3)};` +
      `background-image:url('${v.floors}');background-size:${(100 / PLAN_W).toFixed(3)}% auto;` +
      `background-position:${(PLAN_X / (1 - PLAN_W) * 100).toFixed(3)}% ${(T / (1 - H) * 100).toFixed(3)}%"></div>`;
  }).join("");
  return `<div class="viewer" data-stage="building">
    <div class="vtop">
      <div class="vtabs" role="group" aria-label="Choose a view">
        <button type="button" class="vbtn" data-go="building" aria-pressed="true">Exterior</button>
        <button type="button" class="vbtn" data-go="floors" aria-pressed="false">Floor plans</button>
      </div>
      <span class="vnote" aria-live="polite"></span>
    </div>
    <div class="vbody">
      <div class="vstage">
        <button type="button" class="vbuilding" aria-label="Open the floor plans of this building">
          ${sliceHTML(v.building, BUILDING_H, "bs")}
          <span class="vhint">Click the building to open its floor plans</span>
        </button>
        <div class="vfloors" inert>${sliceHTML(v.floors, FLOOR_H, "fl")}${spots}</div>
        <span class="scan"></span>
      </div>
      <div class="vzoom" inert>
        <div class="zstack">${layers}<span class="zsweep"></span></div>
        <div class="zbar">
          <div class="zinfo"><h3 class="zname"></h3><p class="zrooms"></p></div>
          <div class="zctl">
            <button type="button" class="vbtn zprev">Floor above</button>
            <button type="button" class="vbtn znext">Floor below</button>
            <button type="button" class="vbtn zback">All floors</button>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

/* ripple rings from the click point (same effect as clicking a building on the map) */
function ripple(v, e) {
  const stage = v.querySelector(".vstage"), r = stage.getBoundingClientRect();
  const kb = !e.clientX && !e.clientY;                           // keyboard "click" -> centre
  const x = kb ? r.width / 2 : e.clientX - r.left, y = kb ? r.height / 2 : e.clientY - r.top;
  v.style.setProperty("--bx", (x / r.width) * 100 + "%");
  v.style.setProperty("--by", (y / r.height) * 100 + "%");
  for (let i = 0; i < 3; i++) {
    const d = document.createElement("i");
    d.className = "vring";
    d.style.cssText = `left:${x}px;top:${y}px;animation-delay:${i * 0.12}s`;
    stage.appendChild(d);
    setTimeout(() => d.remove(), 1600);
  }
}

function setStage(v, stage, focus = true) {
  const prev = v.dataset.stage;
  if (prev === stage) return;
  v.dataset.stage = stage;
  v.querySelectorAll("[data-go]").forEach((t) =>
    t.setAttribute("aria-pressed", String(t.dataset.go === stage || (stage === "zoom" && t.dataset.go === "floors"))));
  v.querySelector(".vbuilding").inert = stage !== "building";
  v.querySelector(".vfloors").inert = stage !== "floors";
  v.querySelector(".vzoom").inert = stage !== "zoom";
  v.querySelector(".vnote").textContent = NOTES[stage];
  v.querySelectorAll(".fh").forEach((x) => { x.classList.remove("pick"); x.setAttribute("aria-pressed", "false"); });
  const scan = v.querySelector(".scan");
  scan.classList.remove("go");
  if (prev === "building" && stage === "floors") { void scan.offsetWidth; scan.classList.add("go"); }
  if (focus) (stage === "zoom" ? v.querySelector(".zback") : v.querySelector(`[data-go="${stage}"]`)).focus({ preventScroll: true });
}

function zoomFloor(v, i) {
  const [name, t, h] = FLOOR_SPOTS[i];
  v.querySelector(".vfloors").style.setProperty("--oy", t + h / 2 + "%");
  v.style.setProperty("--cur", i);
  v.querySelectorAll(".zf").forEach((z, k) => { z.classList.toggle("on", k === i); z.setAttribute("aria-hidden", String(k !== i)); });
  v.querySelector(".zname").textContent = name;
  v.querySelector(".zrooms").textContent = FLOOR_ROOMS[i].join(", ");
  v.querySelector(".zprev").disabled = i === 0;
  v.querySelector(".znext").disabled = i === FLOOR_SPOTS.length - 1;
  v.dataset.floor = i;
  setStage(v, "zoom");
  v.querySelectorAll(".fh").forEach((x, k) => { x.classList.toggle("pick", k === i); x.setAttribute("aria-pressed", String(k === i)); });
}


/* ---------- Glowing labels ----------
   The names are baked into blueprint.png, so each label is a cropped copy of the image
   with its white pixels turned cyan + blurred into a glow. Box = [x, y, w, h] around the text. */
const LABELS = {
  "au-gym": [546,228,118,32], "canteen-1": [752,308,144,28], "athletic-dorm-2": [855,348,118,54],
  "annex": [392,352,186,56], "plaridel": [610,432,122,56], "marcelo": [230,476,126,56],
  "dorm-1": [1027,506,102,28], "plaza": [624,562,134,52], "j-lebron": [960,613,118,53],
  "general-services": [1124,615,116,82], "kitchen": [988,738,96,26], "paulino-cayco": [658,706,270,32],
  "botanical": [746,765,68,30], "canteen-2": [816,762,138,30], "rizal": [557,843,146,30],
  "florentino": [242,705,192,58],
};
const defs = el("defs", {}, map);
function glowLabel(b, g) {
  const box = LABELS[b.id]; if (!box) return;
  const [x, y, w, h] = box, P = 24;
  const f = el("filter", { id: `lf-${b.id}`, filterUnits: "userSpaceOnUse", x: x - P, y: y - P, width: w + 2 * P, height: h + 2 * P, "color-interpolation-filters": "sRGB" }, defs);
  el("feColorMatrix", { type: "matrix", in: "SourceGraphic", values: "0 0 0 0 .5  0 0 0 0 .89  0 0 0 0 1  1.8 0 0 0 -.3", result: "t" }, f);
  el("feGaussianBlur", { in: "t", stdDeviation: 9, result: "b2" }, f);
  el("feGaussianBlur", { in: "t", stdDeviation: 3, result: "b1" }, f);
  const m = el("feMerge", {}, f);
  ["b2", "b2", "b1", "t"].forEach((r) => el("feMergeNode", { in: r }, m));
  const cp = el("clipPath", { id: `lc-${b.id}` }, defs);
  el("rect", { x, y, width: w, height: h }, cp);
  const out = el("g", { class: "lbl", filter: `url(#lf-${b.id})` }, g);
  const inner = el("g", { "clip-path": `url(#lc-${b.id})` }, out);
  el("image", { href: "blueprint.png?v=10", x: 0, y: 0, width: 1536, height: 1024, preserveAspectRatio: "none" }, inner);
}

/* ---------- Buildings + blank sections ---------- */
BUILDINGS.forEach((b, i) => {
  const g = el("g", { class: "bldg", tabindex: 0, role: "button", "aria-label": b.name, style: `--i:${i}` }, gB);
  el("polygon", { class: "shape", points: b.p, pathLength: 1 }, g);
  glowLabel(b, g);
  b.node = g;
  g.addEventListener("click", () => openBuilding(b));
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openBuilding(b); } });

  const s = document.createElement("section");
  s.className = "section" + (b.viewer ? " has-viewer" : ""); s.id = b.id;
  const body = b.viewer ? viewerHTML(b.viewer) : b.content;
  s.innerHTML = `<div class="frame"><h2>${b.name}</h2><div class="rule"></div><div class="content">${body}</div></div>`;
  sections.appendChild(s);
  b.section = s;
});


const gRoute = el("g", { id: "route" }, map);               // pathway layer: above the buildings, below the START pin

/* ---------- Starting point: the flagpole ----------
   Pin tip sits between the two flagpole brackets on the blueprint (563, 708).
   Stack from the top: START HERE chip, the printed FLAGPOLE label, then the pin. */
const START = [563, 708];
(function drawStart() {
  const g = el("g", { class: "start-pt", transform: `translate(${START[0]} ${START[1]})`, role: "img", "aria-label": "Starting point: the flagpole" }, map);
  g.innerHTML =
    `<g class="sp-in">` +
      `<ellipse class="sp-ring" rx="24" ry="9"/><ellipse class="sp-ring r2" rx="24" ry="9"/><ellipse class="sp-ring r3" rx="24" ry="9"/>` +
      `<ellipse class="sp-base" rx="7" ry="2.6"/>` +
      `<g class="sp-chip"><rect x="-48" y="-66" width="96" height="22" rx="11"/>` +
        `<path class="sp-flag" d="M-38 -60.5v11M-38 -60.5h8l-2.2 3 2.2 3h-8z"/>` +
        `<text x="-22" y="-51" textLength="60" lengthAdjust="spacingAndGlyphs">START HERE</text></g>` +
      `<g class="sp-pin"><path d="M0 0C-2.5-4-7.5-8-7.5-15a7.5 7.5 0 1 1 15 0C7.5-8 2.5-4 0 0Z"/><circle class="sp-dot" cx="0" cy="-15" r="3"/></g>` +
    `</g>`;
})();

/* ---------- Camera zoom (animated viewBox) ---------- */
function flyTo(target, ms = 900) {
  const from = map.getAttribute("viewBox").split(" ").map(Number);
  const start = performance.now();
  cancelAnimationFrame(anim);
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = (now) => {
    const k = ease(Math.min((now - start) / ms, 1));
    map.setAttribute("viewBox", from.map((v, i) => v + (target[i] - v) * k).join(" "));
    if (k < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}
function zoomBox([cx, cy]) {
  const w = 560, h = w * (1024 / 1536);
  return [Math.min(Math.max(cx - w / 2, 0), 1536 - w), Math.min(Math.max(cy - h / 2, 0), 1024 - h), w, h];
}

/* ---------- Pathway: flagpole -> building ----------
   Buildings with a  route: [ [[x,y],...], ... ]  get a "Show pathway" toggle on their page.
   ON  -> the page fades away, the camera frames the route and it draws itself from the flagpole.
   OFF -> the page comes back. Each inner array is one alternative route (map coordinates, 1536x1024). */
const routeBtn = $("#route-btn"), routeCap = $("#route-cap");
let routeOn = false, routeTimer = 0;

function buildRoute(b) {
  gRoute.innerHTML = "";
  b.route.forEach((pts) => {
    const d = "M" + [START, ...pts].map((p) => p.join(" ")).join("L");
    const g = el("g", { class: "rt" }, gRoute);
    el("path", { class: "rt-halo", d, pathLength: 1 }, g);
    el("path", { class: "rt-base", d, pathLength: 1 }, g);
    el("path", { class: "rt-flow", d }, g);
    const [x, y] = pts[pts.length - 1];
    const end = el("g", { class: "rt-end", transform: `translate(${x} ${y})` }, g);
    el("circle", { class: "rt-ring", r: 13 }, end);
    el("circle", { class: "rt-dot", r: 4.5 }, end);
  });
}

function routeBox(b) {                                         // 3:2 camera box around the flagpole + every route
  const pts = [START, ...b.route.flat()], xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = 80;
  const w = Math.min(1536, Math.max(560, x1 - x0 + 2 * pad, (y1 - y0 + 2 * pad) * 1.5)), h = w * (1024 / 1536);
  return [Math.min(Math.max((x0 + x1) / 2 - w / 2, 0), 1536 - w), Math.min(Math.max((y0 + y1) / 2 - h / 2, 0), 1024 - h), w, h];
}

function setRoute(on, quiet = false) {
  const b = current;
  if (!b || !b.route || on === routeOn) return;
  routeOn = on;
  clearTimeout(routeTimer);
  routeBtn.setAttribute("aria-pressed", String(on));
  routeBtn.querySelector("span").textContent = on ? "Hide pathway" : "Show pathway";
  overlay.classList.toggle("peek", on);
  b.section.inert = on;
  routeCap.classList.toggle("show", on);
  if (on) {
    routeCap.textContent = `Pathway: Flagpole \u2192 ${b.name}`;
    buildRoute(b);
    void gRoute.getBoundingClientRect();                       // so the draw-in animation starts from scratch
    gRoute.classList.add("on");
    flyTo(routeBox(b), 1100);
  } else {
    gRoute.classList.remove("on");
    routeTimer = setTimeout(() => (gRoute.innerHTML = ""), 450);
    if (!quiet) flyTo(zoomBox(b.c), 900);
  }
}

/* ---------- Open / close ---------- */
function openBuilding(b) {
  if (current) return;
  current = b;
  document.body.classList.add("viewing");
  sheet.inert = true;                    // keyboard focus stays inside the overlay
  b.node.classList.add("active");

  // ripple rings from the building
  const [cx, cy] = b.c;
  for (let i = 0; i < 3; i++) el("circle", { class: "ring", cx, cy, r: 170 }, gFx);
  setTimeout(() => (gFx.innerHTML = ""), 1500);

  flyTo(zoomBox(b.c));

  // circular reveal starts at the building's on-screen position
  const r = b.node.getBoundingClientRect();
  overlay.style.setProperty("--x", r.left + r.width / 2 + "px");
  overlay.style.setProperty("--y", r.top + r.height / 2 + "px");

  openTimer = setTimeout(() => {
    routeBtn.hidden = !b.route;
    b.section.classList.add("on");
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    void b.section.offsetWidth;            // restart transitions
    b.section.classList.add("show");
    $("#close").focus();
  }, 450);
}

function closeBuilding() {
  if (!current) return;
  const b = current;
  clearTimeout(openTimer);               // closing mid-open must not let the pending open fire
  setRoute(false, true);
  b.section.classList.remove("show");
  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
  flyTo(FULL, 900);
  setTimeout(() => {
    b.section.classList.remove("on");
    const v = b.section.querySelector(".viewer");
    if (v) setStage(v, "building", false);
    b.node.classList.remove("active");
    routeBtn.hidden = true;
    sheet.inert = false;
    document.body.classList.remove("viewing");
    b.node.focus({ preventScroll: true });
    current = null;
  }, 800);
}

$("#close").addEventListener("click", closeBuilding);
routeBtn.addEventListener("click", () => setRoute(!routeOn));
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (routeOn) { setRoute(false); return; }
  const v = current && current.section.querySelector(".viewer");
  if (v && v.dataset.stage === "zoom") setStage(v, "floors");
  else if (v && v.dataset.stage === "floors") setStage(v, "building");
  else closeBuilding();
});

/* ---------- Viewer wiring ---------- */
document.querySelectorAll(".viewer").forEach((v) => {
  const vb = v.querySelector(".vbuilding");
  vb.addEventListener("click", (e) => {
    ripple(v, e);
    vb.classList.add("hit");                                     // outline locks on, like an active building
    setTimeout(() => vb.classList.remove("hit"), 900);
    setStage(v, "floors");
  });
  v.querySelectorAll("[data-go]").forEach((t) => t.addEventListener("click", () => setStage(v, t.dataset.go)));
  v.querySelectorAll(".fh").forEach((f) => f.addEventListener("click", (e) => { ripple(v, e); zoomFloor(v, +f.dataset.i); }));
  v.querySelector(".vfloors").addEventListener("click", (e) => {
    if (e.target.closest(".fh")) return;                       // the floor buttons handle their own clicks
    const r = e.currentTarget.getBoundingClientRect(), y = ((e.clientY - r.top) / r.height) * 100;
    const i = FLOOR_SPOTS.findIndex(([, t, h]) => y >= t && y <= t + h);
    if (i >= 0) { ripple(v, e); zoomFloor(v, i); }
  });
  v.querySelector(".zprev").addEventListener("click", () => zoomFloor(v, +v.dataset.floor - 1));
  v.querySelector(".znext").addEventListener("click", () => zoomFloor(v, +v.dataset.floor + 1));
  v.querySelector(".zback").addEventListener("click", () => setStage(v, "floors"));
});

/* ---------- Search ----------
   Type a building, a floor or a room: "annex", "annex 2nd floor", "annex ground", "computer lab 1", "nb iv".
   Every word you type must match the start of a word in a result. Enter opens the highlighted result
   (the first one by default); a floor or room result opens the building already zoomed on that floor.
   Any building with  viewer: {...}  is indexed automatically from FLOOR_SPOTS / FLOOR_ROOMS. */
const FLOOR_WORDS = ["fourth 4th 4f top", "third 3rd 3f", "second 2nd 2f", "ground first 1st 1f gf"];   // same order as FLOOR_SPOTS
const ALIASES = {                                              // extra words people may type for a building
  "au-gym": "gymnasium", "plaza": "parking", "rizal": "main entrance exit gate", "florentino": "fcj",
  "paulino-cayco": "pch", "j-lebron": "jlb", "general-services": "gsb", "athletic-dorm-2": "dormitory",
};
const TAGS = { building: "BUILDING", floor: "FLOOR", room: "ROOM" };
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const lev = (a, b) => {                                        // edit distance, forgives small typos
  const m = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let p = m[0]; m[0] = i;
    for (let k = 1; k <= b.length; k++) { const t = m[k]; m[k] = Math.min(m[k] + 1, m[k - 1] + 1, p + (a[i - 1] === b[k - 1] ? 0 : 1)); p = t; }
  }
  return m[b.length];
};

const INDEX = [];
BUILDINGS.forEach((b) => {
  const bw = norm(b.name + " " + (ALIASES[b.id] || ""));
  INDEX.push({ type: "building", b, label: b.name, sub: b.viewer ? "Exterior and floor plans" : "Building page", words: bw.split(" ") });
  if (!b.viewer) return;
  FLOOR_SPOTS.forEach(([fname], i) => {
    INDEX.push({ type: "floor", b, floor: i, label: `${b.name} \u00b7 ${fname}`, sub: FLOOR_ROOMS[i].join(", "),
                 words: norm(`${bw} ${fname} ${FLOOR_WORDS[i]}`).split(" ") });
    FLOOR_ROOMS[i].forEach((room) =>
      INDEX.push({ type: "room", b, floor: i, room, label: room, sub: `${b.name} \u00b7 ${fname}`,
                   words: norm(`${room} ${bw} ${fname} ${FLOOR_WORDS[i]}`).split(" ") }));
  });
});

function runSearch(q) {
  const toks = norm(q).split(" ").filter(Boolean);
  if (!toks.length) return [];
  const out = [];
  for (const e of INDEX) {
    let score = 0;
    const ok = toks.every((t) => {
      if (e.words.includes(t)) { score += 3; return true; }
      if (e.words.some((w) => w.startsWith(t))) { score += 1; return true; }
      if (t.length >= 4 && e.words.some((w) => lev(t, w) <= 1 || lev(t, w.slice(0, t.length)) <= 1)) { score += .5; return true; }
      return false;
    });
    if (ok) out.push([score - (e.type === "floor" ? 1.4 : e.words.length * .2) + (e.type === "building" ? .1 : 0), e]);   // the four floors tie, so they list top to bottom
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, 6).map((x) => x[1]);
}

function goTo(e) {
  if (current) return;
  const v = e.b.section.querySelector(".viewer");
  if (v && e.floor != null) {
    zoomFloor(v, e.floor);                                       // set while the page is still hidden: it opens already on that floor
    if (e.room) v.querySelector(".zrooms").innerHTML =
      FLOOR_ROOMS[e.floor].map((r) => (r === e.room ? `<mark>${r}</mark>` : r)).join(", ");
  }
  openBuilding(e.b);
}

const qEl = $("#q"), srEl = $("#sr");
let results = [], sel = -1;
const hl = (b) => BUILDINGS.forEach((x) => x.node.classList.toggle("hl", x === b));

function renderResults() {
  const has = qEl.value.trim() !== "";
  srEl.innerHTML = results.length
    ? results.map((e, i) => `<li id="sr-${i}" role="option" data-i="${i}" aria-selected="${i === sel}">` +
        `<span class="tag">${TAGS[e.type]}</span><span class="t1">${e.label}</span><span class="t2">${e.sub}</span></li>`).join("")
    : has ? `<li class="empty">No match \u2013 try \u201cAnnex 2nd floor\u201d</li>` : "";
  srEl.hidden = !srEl.innerHTML;
  qEl.setAttribute("aria-expanded", String(!srEl.hidden));
  qEl.setAttribute("aria-activedescendant", sel >= 0 ? `sr-${sel}` : "");
  hl(sel >= 0 ? results[sel].b : null);
}
function clearSearch() { qEl.value = ""; results = []; sel = -1; renderResults(); }
function choose(e) { clearSearch(); qEl.blur(); goTo(e); }

qEl.addEventListener("input", () => { results = runSearch(qEl.value); sel = results.length ? 0 : -1; renderResults(); });
qEl.addEventListener("focus", () => { if (qEl.value) { results = runSearch(qEl.value); sel = results.length ? 0 : -1; renderResults(); } });
qEl.addEventListener("blur", () => { srEl.hidden = true; qEl.setAttribute("aria-expanded", "false"); hl(null); });
qEl.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    if (!results.length) return;
    e.preventDefault();
    sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
    renderResults();
    $(`#sr-${sel}`).scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (results[sel]) choose(results[sel]);
  } else if (e.key === "Escape") {
    e.stopPropagation();                                         // do not trigger the page-level Escape handler
    if (qEl.value) clearSearch(); else qEl.blur();
  }
});
srEl.addEventListener("mousedown", (e) => e.preventDefault());   // keep the input focused so the click lands
srEl.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) choose(results[+li.dataset.i]); });
srEl.addEventListener("mouseover", (e) => {
  const li = e.target.closest("li[data-i]");
  if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; renderResults(); }
});
/* show / hide the whole search bar (remembered between visits) */
const sBar = $("#search"), sTog = $("#stoggle");
function setSearch(open, focus = false) {
  sBar.classList.toggle("off", !open);
  sTog.setAttribute("aria-expanded", String(open));
  sTog.setAttribute("aria-label", open ? "Hide search" : "Show search");
  sTog.querySelector("span").textContent = open ? "Hide" : "Search";
  if (!open) { clearSearch(); qEl.blur(); }
  else if (focus) qEl.focus();
  try { localStorage.setItem("au-search-open", open ? "1" : "0"); } catch (_) {}
}
sTog.addEventListener("click", () => setSearch(sBar.classList.contains("off"), true));
let savedOpen = "1";
try { savedOpen = localStorage.getItem("au-search-open") || "1"; } catch (_) {}
setSearch(savedOpen !== "0");

document.addEventListener("keydown", (e) => {                    // "/" jumps to the search box
  if (e.key !== "/" || current || !document.body.classList.contains("go")) return;
  if (/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
  e.preventDefault(); setSearch(true, true);                       // also re-opens it if hidden
});

/* ---------- Start screen ---------- */
const intro = $("#intro"), startBtn = $("#start"), sheet = $(".sheet");
const INTRO_BOX = [384, 256, 768, 512];                         // map starts zoomed in, then pulls back on Start
map.setAttribute("viewBox", INTRO_BOX.join(" "));

(function drawCompass() {                                       // 8-point compass rose, drawn in as the page loads
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const r = i % 2 ? 16 : i % 4 === 0 ? 88 : 56;
    pts.push((Math.cos(a) * r).toFixed(1) + "," + (Math.sin(a) * r).toFixed(1));
  }
  document.querySelector(".intro-compass").innerHTML =
    `<svg viewBox="-112 -112 224 224">` +
    `<circle class="draw" r="100" pathLength="1"/><circle class="draw" r="84" pathLength="1"/>` +
    `<polygon points="${pts.join(" ")}" fill="#e9f6fb" fill-opacity=".92"/>` +
    `<g fill="#e9f6fb" font-family="Barlow Condensed, sans-serif" font-size="18" text-anchor="middle">` +
    `<text y="-104">N</text><text y="112">S</text><text x="-104" y="6">W</text><text x="104" y="6">E</text></g></svg>`;
})();

function startGuide() {
  if (intro.classList.contains("leave")) return;
  const r = startBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  intro.style.setProperty("--sx", x + "px");
  intro.style.setProperty("--sy", y + "px");
  for (let i = 0; i < 3; i++) {                                 // same ripple as clicking a building
    const d = document.createElement("i");
    d.className = "iring";
    d.style.cssText = `left:${x}px;top:${y}px;animation-delay:${i * 0.12}s`;
    intro.appendChild(d);
  }
  intro.classList.add("leave");                                 // iris closes onto the button, revealing the map
  sheet.inert = false;
  flyTo(FULL, 3000);                                            // map pulls back to the full campus
  setTimeout(() => document.body.classList.add("go"), 2300);
  setTimeout(() => { intro.hidden = true; }, 3000);
}
startBtn.addEventListener("click", startGuide);
startBtn.focus({ preventScroll: true });

/* ---------- Route tracer (authoring helper) ----------
   Open the page with  #trace  at the end of the URL, press Start, then click along a walkway on the map.
   Each click adds a point (buildings do not open), Backspace removes the last one, and the console prints
   the array to paste into a building's  route: [ ... ]  (begin just after the flagpole). */
if (location.hash === "#trace") {
  const pts = [], prev = el("polyline", { fill: "none", stroke: "#ff4d6d", "stroke-width": 3, "stroke-linejoin": "round" }, map);
  const show = () => { prev.setAttribute("points", pts.join(" ")); console.log(JSON.stringify(pts)); };
  map.addEventListener("click", (e) => {
    e.stopPropagation();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(map.getScreenCTM().inverse());
    pts.push([Math.round(p.x), Math.round(p.y)]); show();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Backspace") { pts.pop(); show(); } });
}
