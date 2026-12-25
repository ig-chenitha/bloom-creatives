/* Vanilla port of React Bits <AnimatedContent /> (reactbits.dev/animations/animated-content).
   Add data-animated-content to any element: its direct children rise and fade in, one by one,
   when it scrolls into view. Needs GSAP + ScrollTrigger. Content stays visible without them. */
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const config = { distance: 100, duration: 0.8, ease: "power3.out", stagger: 0.08, threshold: 0.1 };
  gsap.registerPlugin(ScrollTrigger);

  document.querySelectorAll("[data-animated-content]").forEach((container) => {
    const targets = container.children.length ? [...container.children] : [container];

    // CSS transitions on transform/opacity would fight GSAP, so pause them until the reveal ends.
    gsap.set(targets, { transition: "none" });
    gsap.fromTo(targets,
      { y: config.distance, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: config.duration,
        ease: config.ease,
        stagger: config.stagger,
        clearProps: "transform,opacity,transition",
        scrollTrigger: { trigger: container, start: `top ${(1 - config.threshold) * 100}%`, once: true }
      });
  });

  window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
})();
