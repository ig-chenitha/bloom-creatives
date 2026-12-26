/* Gives every card the footer's Dark Veil. One hidden veil is rendered and copied into each card,
   because a browser only allows a handful of live WebGL canvases. */
(() => {
  const CARDS = [
    '.about-deck', '.process', '.services', '.bloom-impact', '.cta-band', '.development-glass', '.contact-hero',
    '.gallery-hero', '.pricing', '.digital-store-preview', '.digital-store-hero', '.digital-store-products',
    '.digital-store-note', '.feedback', '.project-detail-page', '.process-card', '.bloom-impact article',
    '.contact-info', '.contact-method', '.contact-form', '.feedback-form', '.feedback-public', '.feedback-public article',
    '.work-card', '.pricing-card', '.digital-store-preview > div > a', '.pricing-custom', '.pricing-custom + div > div',
    '.digital-product-card', '.project-software-list', '.project-detail-image-wrap', '.designer-notice-card',
    '.dash-side', '.dash-info', '.dash-folder', '.dash-meter', '.project-card', '.admin-inquiry-card', '.admin-feedback-card'
  ].join(',');
  if (!window.bloomMountVeil) return;

  const source = document.createElement('div');
  source.setAttribute('aria-hidden', 'true');
  source.dataset.darkVeil = '';
  source.style.cssText = 'position:fixed;left:0;top:0;width:100vw;max-width:1340px;height:640px;max-height:100vh;opacity:0;pointer-events:none;z-index:-3';
  document.body.appendChild(source);
  window.bloomMountVeil(source);
  const master = source.querySelector('canvas');
  if (!master || !source.querySelector('.dark-veil')) return;

  const visible = new Set();
  const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { visible.add(entry.target); paint(entry.target); }
    else visible.delete(entry.target);
  }), { rootMargin: '100px' });

  // The picture is heavily blurred, so a small canvas is enough.
  function paint(card) {
    const veil = card.querySelector(':scope > .card-veil canvas');
    if (!veil || !card.clientWidth) return;
    const width = Math.max(2, Math.round(card.clientWidth / 6));
    const height = Math.max(2, Math.round(card.clientHeight / 6));
    if (veil.width !== width || veil.height !== height) { veil.width = width; veil.height = height; }
    const context = veil.getContext('2d');
    context.clearRect(0, 0, width, height);
    context.drawImage(master, 0, 0, width, height);
  }

  let painted = 0;
  source.addEventListener('veilframe', () => {
    const now = performance.now();
    if (now - painted < 32) return;
    painted = now;
    visible.forEach(paint);
  });

  const decorate = () => document.querySelectorAll(CARDS).forEach(card => {
    if (card.querySelector(':scope > .card-veil')) return;
    card.classList.add('lg-card');
    if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
    const veil = document.createElement('div');
    veil.className = 'card-veil';
    veil.setAttribute('aria-hidden', 'true');
    veil.appendChild(document.createElement('canvas'));
    card.appendChild(veil);
    watcher.observe(card);
  });

  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; decorate(); });
  }).observe(document.body, { childList: true, subtree: true });
  decorate();
})();
