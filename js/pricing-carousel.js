(() => {
  const track = document.querySelector(".pricing-page .pricing-grid");
  if (!track || !window.matchMedia("(max-width: 760px)").matches) return;
  const cards = Array.from(track.querySelectorAll(".pricing-card"));
  if (cards.length < 2) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 0;
  let timer;
  let touching = false;
  const step = () => {
    if (touching || document.hidden || reduced) return;
    index = (index + 1) % cards.length;
    if (index === 0) {
      track.scrollTo({ left: 0, behavior: "smooth" });
    } else {
      track.scrollTo({ left: cards[index].offsetLeft - track.offsetLeft - 16, behavior: "smooth" });
    }
  };
  const restart = () => { clearInterval(timer); timer = setInterval(step, 4200); };
  track.addEventListener("touchstart", () => { touching = true; }, { passive: true });
  track.addEventListener("touchend", () => {
    touching = false;
    const center = track.scrollLeft + track.clientWidth / 2;
    index = cards.reduce((best, card, i) => {
      const mid = card.offsetLeft - track.offsetLeft + card.offsetWidth / 2;
      return Math.abs(mid-center) < Math.abs((cards[best].offsetLeft-track.offsetLeft+cards[best].offsetWidth/2)-center) ? i : best;
    }, 0);
    restart();
  }, { passive: true });
  track.addEventListener("pointerdown", () => { touching = true; });
  track.addEventListener("pointerup", () => { touching = false; restart(); });
  restart();
})();