// Home page "Selected works". Rebuild js/drift-wall.js after editing:
//   npm i --no-save react react-dom esbuild
//   npx esbuild src/drift-wall/mount.jsx --bundle --minify --jsx=automatic --loader:.css=empty \
//     --define:process.env.NODE_ENV='"production"' --outfile=js/drift-wall.js
import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import DriftWall from './DriftWall';

const section = document.getElementById('work');
const root = document.getElementById('works-wall');
// The posters come from the existing list in the page, which stays as the fallback without this script.
const posters = [...(section?.querySelectorAll('.wp-track:not(.wp-track-copy) .wp-card') || [])].map(card => {
  const image = card.querySelector('img').getAttribute('src');
  return { image, href: image, title: card.querySelector('h3').textContent.trim() };
});

// Column counts share no divisor with the 9 posters, so every column cycles through all of them.
const layout = width => {
  const columns = width < 600 ? 2 : width < 1100 ? 4 : 5;
  const gap = width < 600 ? 12 : 18;
  const tileWidth = Math.round(Math.min(280, (width * 0.82) / columns - gap));
  // 4:5, the shape of the posters
  return { columns, gap, tileWidth, tileHeight: Math.round(tileWidth * 1.25) };
};

function Wall() {
  const [width, setWidth] = useState(root.clientWidth);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  const size = layout(width || window.innerWidth);
  // The wall deals items to columns in turn. Start each column at a different poster so
  // neighbours don't match, and give every column the whole set.
  const step = Math.round(posters.length / size.columns);
  const items = Array.from({ length: posters.length * size.columns }, (_, i) =>
    posters[(Math.floor(i / size.columns) + (i % size.columns) * step) % posters.length]);
  return (
    <DriftWall items={items} {...size} radius={12} tilt={12} turn={width < 600 ? -6 : -10} depth={100} speed={34}
      fade={0.22} dim={1} overlayColor="#08060f" />
  );
}

if (root && posters.length) {
  section.classList.add('has-wall');
  createRoot(root).render(<Wall />);
}
