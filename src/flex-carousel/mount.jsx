// Home page "Selected works". Rebuild js/flex-carousel.js after editing:
//   npm i --no-save react react-dom ogl esbuild
//   npx esbuild src/flex-carousel/mount.jsx --bundle --minify --jsx=automatic --loader:.css=empty \
//     --define:process.env.NODE_ENV='"production"' --outfile=js/flex-carousel.js
import { createRoot } from 'react-dom/client';
import FlexCarousel from './FlexCarousel';

const section = document.getElementById('work');
const root = document.getElementById('works-carousel');
// The posters come from the existing list in the page, which stays as the fallback without WebGL2.
const items = [...(section?.querySelectorAll('.wp-track:not(.wp-track-copy) .wp-card') || [])].map(card => {
  const image = card.querySelector('img');
  return {
    src: image.getAttribute('src'),
    alt: image.alt,
    title: card.querySelector('h3').textContent.trim(),
    subtitle: card.querySelector('.wp-meta span').textContent.split('/').pop().trim()
  };
});

const phone = window.matchMedia('(max-width: 600px)').matches;

if (root && items.length && document.createElement('canvas').getContext('webgl2')) {
  section.classList.add('has-flex');
  createRoot(root).render(
    <FlexCarousel items={items} preset="liquid" intro="rise" cardHeight={phone ? 0.52 : 0.62} bend={phone ? 0.2 : undefined} gap={12} squeeze={0.2}
      focusOnClick captions captureWheel={false} autoplay interval={4} />
  );
}
