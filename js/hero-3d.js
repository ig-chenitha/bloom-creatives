import * as THREE from 'https://esm.sh/three@0.169.0';
import { RoomEnvironment } from 'https://esm.sh/three@0.169.0/examples/jsm/environments/RoomEnvironment.js';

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


    // Hero (desktop and mobile): an organic,
    // physically shaded glass-and-porcelain bloom.
    {
      const bloom = new THREE.Group();
      scene.add(bloom);

      const petalShape = new THREE.Shape();
      petalShape.moveTo(0, 0);
      petalShape.bezierCurveTo(-0.18, 0.24, -0.72, 0.78, -0.66, 1.38);
      petalShape.bezierCurveTo(-0.62, 1.88, -0.28, 2.18, 0, 2.28);
      petalShape.bezierCurveTo(0.28, 2.18, 0.62, 1.88, 0.66, 1.38);
      petalShape.bezierCurveTo(0.72, 0.78, 0.18, 0.24, 0, 0);

      const petalGeometry = new THREE.ExtrudeGeometry(petalShape, {
        depth: 0.075, bevelEnabled: true, bevelSegments: 4,
        steps: 1, bevelSize: 0.055, bevelThickness: 0.045, curveSegments: 24
      });
      petalGeometry.translate(0, -0.12, -0.035);
      petalGeometry.computeVertexNormals();

      const petalMaterials = [
        new THREE.MeshPhysicalMaterial({
          color: 0xb9b5e8, roughness: 0.2, metalness: 0.06,
          transmission: 0.2, thickness: 0.32, ior: 1.42,
          clearcoat: 1, clearcoatRoughness: 0.16,
          sheen: 0.45, sheenColor: 0xaaa5ff, envMapIntensity: 1.4,
          side: THREE.DoubleSide
        }),
        new THREE.MeshPhysicalMaterial({
          color: 0xe1e0f2, roughness: 0.25, metalness: 0.025,
          transmission: 0.12, thickness: 0.24, ior: 1.38,
          clearcoat: 1, clearcoatRoughness: 0.2,
          sheen: 0.35, sheenColor: 0xc4c0ff, envMapIntensity: 1.3,
          side: THREE.DoubleSide
        }),
        new THREE.MeshPhysicalMaterial({
          color: 0x8985c9, roughness: 0.24, metalness: 0.08,
          transmission: 0.16, thickness: 0.28, ior: 1.4,
          clearcoat: 1, clearcoatRoughness: 0.18,
          envMapIntensity: 1.35, side: THREE.DoubleSide
        })
      ];

      const petalLayers = [
        { count: 9, radius: 0.12, scale: 1, tilt: 0.18, z: -0.08, material: 0 },
        { count: 7, radius: 0.08, scale: 0.78, tilt: 0.48, z: 0.12, material: 1 },
        { count: 5, radius: 0.035, scale: 0.55, tilt: 0.72, z: 0.29, material: 2 }
      ];
      const petalMeshes = [];
      petalLayers.forEach((layer, layerIndex) => {
        for (let i = 0; i < layer.count; i++) {
          const petal = new THREE.Mesh(petalGeometry, petalMaterials[layer.material]);
          const angle = (i / layer.count) * Math.PI * 2 + layerIndex * 0.23;
          petal.position.set(
            Math.cos(angle) * layer.radius,
            Math.sin(angle) * layer.radius,
            layer.z
          );
          petal.rotation.z = angle - Math.PI / 2;
          petal.rotation.x = layer.tilt + Math.sin(i * 2.4) * 0.045;
          petal.rotation.y = Math.cos(i * 1.7) * 0.08;
          petal.scale.setScalar(layer.scale * (0.94 + 0.08 * Math.sin(i * 4.1)));
          bloom.add(petal);
          petalMeshes.push({ mesh: petal, phase: i * 0.7 + layerIndex });
        }
      });

      const heart = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 48, 32),
        new THREE.MeshPhysicalMaterial({
          color: 0xd8d5e6, roughness: 0.3, metalness: 0.22,
          clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.5
        })
      );
      heart.scale.set(1, 0.82, 0.58);
      heart.position.z = 0.31;
      bloom.add(heart);

      const filamentMaterial = new THREE.MeshStandardMaterial({
        color: 0xe8e4d7, metalness: 0.55, roughness: 0.3
      });
      const pollenMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xd9d2b9, metalness: 0.42, roughness: 0.26,
        clearcoat: 0.8
      });
      for (let i = 0; i < 24; i++) {
        const angle = i / 24 * Math.PI * 2;
        const radius = 0.12 + (i % 4) * 0.035;
        const height = 0.2 + (i % 5) * 0.025;
        const filament = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.018, height, 8),
          filamentMaterial
        );
        filament.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.48 + height * 0.35);
        filament.rotation.x = Math.PI / 2 - 0.18;
        filament.rotation.z = -angle;
        bloom.add(filament);
        const pollen = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), pollenMaterial);
        pollen.position.set(Math.cos(angle) * radius * 1.15, Math.sin(angle) * radius * 1.15, 0.62 + height * 0.45);
        bloom.add(pollen);
      }

      bloom.scale.setScalar(isMobile ? 0.57 : 0.82);
      bloom.rotation.set(0.2, -0.28, -0.12);
      bloom.position.set(0.1, -0.04, 0);
      camera.position.set(0, 0.05, isMobile ? 7.8 : 7.1);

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
          frame = 0; previousFrame = 0;
        } else if (visible && !reduceMotion && !frame) animate();
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);
      visibility.observe(host);

      function animate(now = performance.now()) {
        if (disposed || !visible || document.hidden) {
          frame = 0; previousFrame = 0; return;
        }
        frame = requestAnimationFrame(animate);
        if (now - lastRender < 1000 / 60) return;
        const delta = previousFrame ? Math.min((now - previousFrame) / 1000, 0.05) : 1 / 60;
        previousFrame = now; lastRender = now;
        const t = clock.getElapsedTime();
        bloom.rotation.y = -0.28 + Math.sin(t * 0.22) * 0.12;
        bloom.rotation.x = 0.2 + Math.sin(t * 0.31) * 0.035;
        bloom.rotation.z = -0.12 + Math.sin(t * 0.18) * 0.035;
        bloom.position.y = -0.04 + Math.sin(t * 0.55) * 0.055;
        petalMeshes.forEach(({ mesh, phase }) => {
          mesh.rotation.x += Math.sin(t * 0.42 + phase) * delta * 0.006;
        });
        violet.position.x = Math.cos(t * 0.28) * 3.8;
        violet.position.y = Math.sin(t * 0.32) * 2.8;
        cyan.position.x = Math.sin(t * 0.25) * 3.4;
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
        petalGeometry.dispose();
        petalMaterials.forEach(material => material.dispose());
        heart.geometry.dispose(); heart.material.dispose();
        filamentMaterial.dispose(); pollenMaterial.dispose();
        renderer.dispose(); if (env) env.dispose();
      }, { once: true });
    }
  } catch (error) {
    console.error('BLOOM hero 3D could not initialize:', error);
    host.classList.add('hero-3d-unavailable');
  }
}
