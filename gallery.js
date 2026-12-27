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
    photo.style.setProperty("--ratio", next.naturalWidth / next.naturalHeight);
    photo.src = next.src;
    photo.alt = IMAGES[target].title;
    photo.classList.remove("swap");
    void photo.offsetWidth; // restart the fade
    photo.classList.add("swap");
    $("caption").textContent = IMAGES[target].title;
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
  if (to === undefined) return;
  e.preventDefault();
  show(to);
});

let startX = null;
viewer.addEventListener("touchstart", (e) => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
viewer.addEventListener("touchend", (e) => {
  if (startX === null) return;
  const dx = e.changedTouches[0].clientX - startX;
  startX = null;
  if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
});
