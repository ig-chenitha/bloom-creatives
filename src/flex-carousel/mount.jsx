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

// Whole posters on screen: 5 on desktop, 3 on tablets and phones. Follows rotation and resizing.
const queries = [window.matchMedia('(max-width: 600px)'), window.matchMedia('(max-width: 1024px)')];
const layout = () => {
  const [phone, tablet] = queries.map(query => query.matches);
  return { visibleCards: tablet ? 3 : 5, bend: phone ? 0.2 : undefined };
};

if (root && items.length && document.createElement('canvas').getContext('webgl2')) {
  section.classList.add('has-flex');
  const app = createRoot(root);
  const draw = () => app.render(
    <FlexCarousel items={items} preset="liquid" intro="rise" cardHeight={0.62} gap={12} squeeze={0.2}
      focusOnClick captions captureWheel={false} autoplay interval={4} {...layout()} />
  );
  queries.forEach(query => query.addEventListener('change', draw));
  draw();
}
