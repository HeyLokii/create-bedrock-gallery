const $ = (id) => document.getElementById(id);
const gallery = $("gallery"), viewer = $("viewer"), photo = $("photo");
const src = (i) => "images/" + encodeURIComponent(IMAGES[i].file);
let current = 0;

IMAGES.forEach((item, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "item";
  const img = new Image();
  img.alt = item.title;
  img.decoding = "async";
  img.loading = i < 6 ? "eager" : "lazy";
  img.onload = () => img.classList.add("ready");
  img.src = src(i);
  button.append(img);
  button.onclick = () => { show(i); viewer.showModal(); };
  gallery.append(button);
});

function show(i) {
  current = (i + IMAGES.length) % IMAGES.length;
  const target = current;
  const next = new Image();
  next.onload = () => {
    if (target !== current) return; // user already moved on
    setZoom(1);
    photo.style.setProperty("--ratio", next.naturalWidth / next.naturalHeight);
    photo.src = next.src;
    photo.alt = IMAGES[target].title;
    photo.classList.remove("swap");
    void photo.offsetWidth; // restart the fade
    photo.classList.add("swap");
    $("count").textContent = `${target + 1} / ${IMAGES.length}`;
    // Preload neighbours
    for (const step of [1, -1]) new Image().src = src((target + step + IMAGES.length) % IMAGES.length);
  };
  next.src = src(target);
}

viewer.querySelector(".prev").onclick = () => show(current - 1);
viewer.querySelector(".next").onclick = () => show(current + 1);
viewer.querySelector(".close").onclick = () => viewer.close();
viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener("close", () => gallery.children[current].focus());

// Esc is handled natively by <dialog>
viewer.addEventListener("keydown", (e) => {
  const to = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: IMAGES.length - 1 }[e.key];
  const zoomTo = { "+": scale * 1.5, "=": scale * 1.5, "-": scale / 1.5, "0": 1 }[e.key];
  if (zoomTo && !e.ctrlKey && !e.metaKey) return setZoom(zoomTo);
  if (to === undefined) return;
  e.preventDefault();
  show(to);
});

// Zoom: click, wheel, magnifier button or + / - / 0; drag to move
const MAX_ZOOM = 5, CLICK_ZOOM = 2.5;
const zoomButton = viewer.querySelector(".zoom");
let scale = 1, x = 0, y = 0, drag = null, dragged = false;

function moveTo(nx, ny) {
  // Never drag the image away from its own frame
  const maxX = photo.offsetWidth * (scale - 1) / 2, maxY = photo.offsetHeight * (scale - 1) / 2;
  x = Math.max(-maxX, Math.min(maxX, nx));
  y = Math.max(-maxY, Math.min(maxY, ny));
  photo.style.transform = scale === 1 ? "" : `translate(${x}px, ${y}px) scale(${scale})`;
}

// Zooms around a screen point, or around the centre when none is given
function setZoom(value, point) {
  const old = scale;
  scale = Math.max(1, Math.min(MAX_ZOOM, value));
  if (scale < 1.05) scale = 1;
  const box = photo.parentElement.getBoundingClientRect();
  const px = point ? point.clientX - box.left - photo.offsetWidth / 2 : 0;
  const py = point ? point.clientY - box.top - photo.offsetHeight / 2 : 0;
  moveTo(px - (px - x) * scale / old, py - (py - y) * scale / old);
  viewer.classList.toggle("zoomed", scale > 1);
  zoomButton.setAttribute("aria-pressed", scale > 1);
}

zoomButton.onclick = () => setZoom(scale > 1 ? 1 : CLICK_ZOOM);
photo.onclick = (e) => { if (!dragged) setZoom(scale > 1 ? 1 : CLICK_ZOOM, e); };
viewer.addEventListener("wheel", (e) => {
  e.preventDefault();
  setZoom(scale * Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * .0025), e);
}, { passive: false });

photo.onpointerdown = (e) => {
  dragged = false;
  if (scale === 1 || e.button !== 0) return;
  drag = { px: e.clientX, py: e.clientY, x, y };
  photo.setPointerCapture(e.pointerId);
};
photo.onpointermove = (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
  if (!dragged && Math.hypot(dx, dy) < 5) return;
  dragged = true;
  photo.classList.add("dragging");
  moveTo(drag.x + dx, drag.y + dy);
};
photo.onpointerup = photo.onpointercancel = () => { drag = null; photo.classList.remove("dragging"); };
viewer.addEventListener("close", () => setZoom(1));

let startX = null;
viewer.addEventListener("touchstart", (e) => { startX = scale === 1 && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
viewer.addEventListener("touchend", (e) => {
  if (startX === null) return;
  const dx = e.changedTouches[0].clientX - startX;
  startX = null;
  if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
});
