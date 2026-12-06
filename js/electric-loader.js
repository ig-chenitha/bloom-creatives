(() => {
  const canvas = document.querySelector(".electric-logo-canvas");
  const loader = document.getElementById("bloom-loader");
  if (!canvas || !loader) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const image = new Image();
  image.decoding = "async";
  image.src = "assets/Bloom%20White%20Symbol%20Removebg.png";

  const offscreen = document.createElement("canvas");
  offscreen.width = 1024;
  offscreen.height = 1024;
  const offCtx = offscreen.getContext("2d", { willReadFrequently: true });

  let edgePoints = [];
  let raf = 0;
  let last = 0;
  let elapsed = 0;
  let sparks = [];
  let width = 1024;
  let height = 1024;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.round(rect.width * dpr));
    height = Math.max(1, Math.round(rect.height * dpr));
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const traceEdges = () => {
    if (!offCtx) return;
    offCtx.clearRect(0, 0, offscreen.width, offscreen.height);
    offCtx.drawImage(image, 0, 0, offscreen.width, offscreen.height);
    const pixels = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
    const data = pixels.data;
    const step = 3;
    for (let y = 2; y < offscreen.height - 2; y += step) {
      for (let x = 2; x < offscreen.width - 2; x += step) {
        const i = (y * offscreen.width + x) * 4;
        if (data[i + 3] < 80) continue;
        const nearClear =
          data[i - 4 * 4 + 3] < 80 ||
          data[i + 4 * 4 + 3] < 80 ||
          data[i - offscreen.width * 4 + 3] < 80 ||
          data[i + offscreen.width * 4 + 3] < 80;
        if (nearClear) edgePoints.push({ x, y });
      }
    }
  };

  const drawLogo = (time) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(w / 1024, h / 1024);

    ctx.shadowColor = "rgba(173,109,255,.95)";
    ctx.shadowBlur = 16;
    ctx.globalAlpha = 0.98;
    ctx.drawImage(offscreen, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    const fill = ctx.createLinearGradient(0, 0, 0, 1024);
    fill.addColorStop(0, "#f4eaff");
    fill.addColorStop(.48, "#c99aff");
    fill.addColorStop(1, "#8f4dff");
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowBlur = 0;

    if (!reducedMotion) {
      const count = Math.min(12, Math.max(5, Math.floor(edgePoints.length / 220)));
      for (let i = 0; i < count; i++) {
        const point = edgePoints[Math.floor(Math.random() * edgePoints.length)];
        if (!point) continue;
        const angle = Math.random() * Math.PI * 2;
        const length = 18 + Math.random() * 54;
        const bend = (Math.random() - .5) * 32;
        const x2 = point.x + Math.cos(angle) * length;
        const y2 = point.y + Math.sin(angle) * length;
        const mx = (point.x + x2) / 2 + bend;
        const my = (point.y + y2) / 2 - bend;

        ctx.beginPath();
        ctx.moveTo(point.x, point.y);
        ctx.lineTo(mx, my);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = "rgba(236,199,255,.95)";
        ctx.lineWidth = 2 + Math.random() * 1.5;
        ctx.shadowColor = "#ad6dff";
        ctx.shadowBlur = 18;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x2, y2, 2 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.shadowBlur = 16;
        ctx.fill();
      }

      const sweepX = (time * 125) % 1250 - 100;
      ctx.globalCompositeOperation = "screen";
      const beam = ctx.createLinearGradient(sweepX - 100, 0, sweepX + 100, 0);
      beam.addColorStop(0, "rgba(255,255,255,0)");
      beam.addColorStop(.5, "rgba(255,255,255,.52)");
      beam.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, 1024, 1024);
    }
    ctx.restore();
  };

  const frame = (now) => {
    raf = 0;
    if (loader.classList.contains("is-hidden")) return;
    const dt = Math.min(.05, Math.max(0, (now - (last || now)) / 1000));
    last = now;
    elapsed += dt;
    drawLogo(elapsed);
    if (!reducedMotion) raf = requestAnimationFrame(frame);
  };

  image.onload = () => {
    traceEdges();
    resize();
    drawLogo(0);
    if (!reducedMotion) raf = requestAnimationFrame(frame);
  };
  image.onerror = () => {
    resize();
    ctx.drawImage(image, 0, 0, canvas.clientWidth, canvas.clientHeight);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const cleanupObserver = new MutationObserver(() => {
    if (!document.body.contains(loader)) {
      cancelAnimationFrame(raf);
      observer.disconnect();
      cleanupObserver.disconnect();
    }
  });
  cleanupObserver.observe(document.body, { childList: true });
})();