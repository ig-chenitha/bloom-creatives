import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

(() => {
  const canvas = document.getElementById("bloom-gallery-canvas");
  const stage = canvas?.closest(".bloom-3d-stage");
  if (!canvas || !stage) return;

  const sourceButtons = [...document.querySelectorAll(".work-image-button")];
  if (!sourceButtons.length) return;

  const items = sourceButtons.map((button, index) => ({
    image: button.dataset.full,
    title: button.closest(".work-card")?.querySelector("h3")?.textContent?.trim() || `Selected work ${index + 1}`,
    button
  }));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 13.2);
  const ambient = new THREE.AmbientLight(0xffffff, 2.2);
  scene.add(ambient);

  const loader = new THREE.TextureLoader();
  const geometry = new THREE.PlaneGeometry(2.05, 2.72, 1, 1);
  const cards = [];
  let active = 0;
  let targetOffset = 0;
  let currentOffset = 0;
  let pointerDown = false;
  let dragged = false;
  let pointerX = 0;
  let dragStart = 0;
  let lastTap = 0;
  let raf = 0;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  items.forEach((item, index) => {
    const material = new THREE.MeshBasicMaterial({ color: 0x242033, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.index = index;
    scene.add(mesh);
    cards.push(mesh);
    loader.load(item.image, texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      material.map = texture;
      material.color.set(0xffffff);
      material.needsUpdate = true;
    }, undefined, () => {});
  });

  const countEl = stage.querySelector(".bloom-3d-count");
  const titleEl = stage.querySelector(".bloom-3d-title");
  const clampIndex = value => (value % items.length + items.length) % items.length;
  const setActive = index => {
    active = clampIndex(index);
    targetOffset = active;
    if (countEl) countEl.textContent = `${String(active + 1).padStart(2,"0")} / ${String(items.length).padStart(2,"0")}`;
    if (titleEl) titleEl.textContent = items[active].title;
  };
  const openSelected = index => items[clampIndex(index)].button.click();

  function resize() {
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width < 600 ? 15.3 : 13.2;
    camera.updateProjectionMatrix();
  }

  function render() {
    currentOffset += (targetOffset - currentOffset) * 0.095;
    const center = Math.round(currentOffset);
    cards.forEach((mesh, index) => {
      let relative = index - currentOffset;
      relative = ((relative + items.length / 2) % items.length + items.length) % items.length - items.length / 2;
      const x = relative * 2.35;
      mesh.position.set(x, -0.045 * x * x + 0.05, -0.105 * x * x);
      mesh.rotation.y = -relative * 0.16;
      const distance = Math.abs(relative);
      const scale = Math.max(0.68, 1 - distance * 0.075);
      mesh.scale.set(scale, scale, 1);
      mesh.material.opacity = Math.max(0.35, 1 - distance * 0.13);
      mesh.material.transparent = true;
      mesh.renderOrder = 20 - Math.round(distance);
    });
    renderer.render(scene, camera);
    raf = requestAnimationFrame(render);
  }

  function moveTo(index) { setActive(index); }
  stage.querySelector(".bloom-3d-prev")?.addEventListener("click", () => moveTo(active - 1));
  stage.querySelector(".bloom-3d-next")?.addEventListener("click", () => moveTo(active + 1));

  stage.addEventListener("pointerdown", event => {
    pointerDown = true;
    dragged = false;
    pointerX = event.clientX;
    dragStart = targetOffset;
    stage.setPointerCapture?.(event.pointerId);
  });
  stage.addEventListener("pointermove", event => {
    if (!pointerDown) return;
    const delta = event.clientX - pointerX;
    if (Math.abs(delta) > 5) dragged = true;
    targetOffset = dragStart - delta / Math.max(150, stage.clientWidth * 0.19);
    const nearest = Math.round(targetOffset);
    if (nearest !== active) {
      active = clampIndex(nearest);
      if (countEl) countEl.textContent = `${String(active + 1).padStart(2,"0")} / ${String(items.length).padStart(2,"0")}`;
      if (titleEl) titleEl.textContent = items[active].title;
    }
  });
  const endPointer = () => { pointerDown = false; if (dragged) targetOffset = Math.round(targetOffset); };
  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);
  stage.addEventListener("click", event => {
    if (dragged) { dragged = false; return; }
    if (event.target.closest("button")) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(cards, false)[0];
    if (hit) openSelected(hit.object.userData.index);
  });
  stage.addEventListener("wheel", event => {
    event.preventDefault();
    moveTo(active + (event.deltaY > 0 || event.deltaX > 0 ? 1 : -1));
  }, { passive: false });

  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else if (!raf) render();
  });
  resize();
  setActive(0);
  render();
})();
