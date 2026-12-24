import * as THREE from 'three';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/environments/RoomEnvironment.js';

const host = document.getElementById('hero-3d');
const canvas = host?.querySelector('canvas');
if (host && canvas) {
  let renderer, frame = 0, visible = true, disposed = false;
  const isMobile = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  const isLowPower = false; // Keep the same high-fidelity 3D materials and geometry on mobile and desktop.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastRender = 0;
  let lastLightUpdate = 0;
  let previousFrame = 0;
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.25, 6.2);

    renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: true, powerPreference: 'high-performance'
    });
    // Keep crisp geometry and materials on phones while avoiding excessive GPU fill-rate.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    let env = null;
    // Environment-map generation is expensive on phones; desktop keeps the full glass finish.
    if (!isLowPower) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      env = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = env.texture;
      scene.environmentIntensity = 1.35;
      pmrem.dispose();
    }

    scene.add(new THREE.AmbientLight(0x231942, 0.7));
    const key = new THREE.DirectionalLight(0xa5b4fc, 3.2);
    key.position.set(4.5, 6, 5); scene.add(key);
    const violet = new THREE.PointLight(0x7c3aed, 18, 22);
    violet.position.set(-4, -2.5, 3.5); scene.add(violet);
    const cyan = new THREE.PointLight(0x3b82f6, 16, 22);
    cyan.position.set(3.5, -3.5, -2.5); scene.add(cyan);
    const rim = new THREE.DirectionalLight(0xc4b5fd, 2.4);
    rim.position.set(-5, 4, -5); scene.add(rim);

    const sculpture = new THREE.Group();
    scene.add(sculpture);

    function makeCurve(p, q, scale, phase, radialFreq, radialAmp, waveAmp) {
      const points = [];
      for (let i = 0; i <= 260; i++) {
        const t = i / 260 * Math.PI * 2;
        const r = (2 + Math.cos(q * t + phase)) *
          (1 + radialAmp * Math.sin(radialFreq * t - phase * 0.5));
        const xb = r * Math.cos(p * t + phase * 0.35);
        const yb = r * Math.sin(p * t + phase * 0.35);
        const zb = 1.35 * Math.sin(q * t + phase) +
          waveAmp * Math.cos((p + q) * t * 0.5 + phase);
        const tilt = 0.42;
        points.push(new THREE.Vector3(
          xb * scale,
          (yb * Math.cos(tilt) - zb * Math.sin(tilt)) * scale,
          (yb * Math.sin(tilt) + zb * Math.cos(tilt)) * scale
        ));
      }
      return new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5);
    }

    function makeRibbon(curve, tubularSegments, radialSegments, radius, flatten, twists) {
      const frames = curve.computeFrenetFrames(tubularSegments, true);
      const positions = [], indices = [];
      const vertex = new THREE.Vector3(), normal = new THREE.Vector3();
      for (let i = 0; i <= tubularSegments; i++) {
        const u = i / tubularSegments, point = curve.getPointAt(u);
        const N = frames.normals[i], B = frames.binormals[i];
        const mod = 0.75 + 0.35 * Math.sin(u * Math.PI * 6 + twists);
        const rx = radius * flatten * mod;
        const ry = radius * (2 - flatten) * (0.85 + 0.25 * Math.cos(u * Math.PI * 4));
        const twist = u * Math.PI * 2 * twists;
        const ca = Math.cos(twist), sa = Math.sin(twist);
        for (let j = 0; j <= radialSegments; j++) {
          const v = j / radialSegments * Math.PI * 2;
          const lx = rx * Math.cos(v), ly = ry * Math.sin(v);
          normal.set(0,0,0).addScaledVector(N, lx * ca - ly * sa)
            .addScaledVector(B, lx * sa + ly * ca);
          vertex.copy(point).add(normal);
          positions.push(vertex.x, vertex.y, vertex.z);
        }
      }
      const stride = radialSegments + 1;
      for (let i = 0; i < tubularSegments; i++) {
        for (let j = 0; j < radialSegments; j++) {
          const a = i * stride + j, b = (i + 1) * stride + j;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    }

    const strands = [
      [2,3,.56,0,3,.14,.55,.24,1.55,2,0x3b49df,0x4f46e5,.92,1.56],
      [2,3,.54,1.05,4,.16,.65,.21,1.65,3,0x6366f1,0x7c3aed,.88,1.62],
      [2,3,.52,2.15,3,.18,.48,.19,1.45,2,0x2563eb,0x3730a3,.90,1.52],
      [3,4,.44,.65,2,.12,.40,.16,1.50,2,0x7c3aed,0x5b21b6,.84,1.68],
      [2,5,.48,3.4,3,.15,.52,.17,1.60,3,0x4338ca,0x1d4ed8,.86,1.58]
    ];
    strands.forEach(([p,q,scale,phase,freq,amp,wave,radius,flatten,twists,color,attenuation,opacity,ior]) => {
      const curve = makeCurve(p,q,scale,phase,freq,amp,wave);
      const geometry = makeRibbon(curve, 280, 28, radius, flatten, twists);
      const material = isLowPower
        ? new THREE.MeshStandardMaterial({
            color, emissive: 0x120826, emissiveIntensity: .32,
            roughness: .2, metalness: .28, transparent: true, opacity,
            side: THREE.DoubleSide
          })
        : new THREE.MeshPhysicalMaterial({
            color, emissive: 0x120826, emissiveIntensity: .25,
            roughness: .06, metalness: .02, transmission: .84,
            transparent: true, opacity, ior, thickness: 1.35,
            attenuationColor: attenuation, attenuationDistance: 1.6,
            clearcoat: 1, clearcoatRoughness: .04,
            specularIntensity: 1, specularColor: 0xe0e7ff,
            envMapIntensity: 1.85, side: THREE.DoubleSide
          });
      sculpture.add(new THREE.Mesh(geometry, material));
    });

    sculpture.rotation.set(.35, -.45, .25);
    const clock = new THREE.Clock();
    const resize = () => {
      const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    const visibility = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible && !document.hidden && !frame && !reduceMotion) animate();
      if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; previousFrame = 0; }
    });
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        previousFrame = 0;
      } else if (visible && !reduceMotion && !frame) {
        animate();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    visibility.observe(host);

    function animate(now = performance.now()) {
      if (disposed || !visible || document.hidden) {
        frame = 0;
        previousFrame = 0;
        return;
      }
      frame = requestAnimationFrame(animate);
      // A steady mobile render cadence prevents thermal/GPU overload without reducing scene detail.
      const targetFrameInterval = 1000 / (isMobile ? 30 : 60);
      if (now - lastRender < targetFrameInterval) return;
      const delta = previousFrame ? Math.min((now - previousFrame) / 1000, 0.05) : 1 / 60;
      previousFrame = now;
      lastRender = now;
      const t = clock.getElapsedTime();

      // Time-based rotation avoids speed jumps when a phone briefly misses a frame.
      sculpture.rotation.y += .39 * delta;
      sculpture.rotation.x = .35 + Math.sin(t * .45) * .12;

      // Moving lights update at 30 Hz; the sculpture still renders at up to 60 Hz.
      // Their paths, colours, intensity and the glass materials remain unchanged.
      if (now - lastLightUpdate >= 1000 / 30) {
        lastLightUpdate = now;
        violet.position.x = Math.cos(t * .6) * 4.2;
        violet.position.y = Math.sin(t * .5) * 3;
        cyan.position.x = Math.sin(t * .55) * 4;
      }
      renderer.render(scene, camera);
    }
    resize();
    if (reduceMotion) renderer.render(scene, camera);
    else animate();
    window.addEventListener('pagehide', () => {
      disposed = true;
      observer.disconnect(); visibility.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (frame) cancelAnimationFrame(frame);
      renderer.dispose(); if (env) env.dispose();
    }, { once: true });
  } catch (error) {
    console.error('BLOOM hero 3D could not initialize:', error);
    host.classList.add('hero-3d-unavailable');
  }
}
