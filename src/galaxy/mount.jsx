// Site-wide starfield behind every page. Rebuild js/galaxy.js after editing:
//   npm i --no-save react react-dom esbuild
//   npx esbuild src/galaxy/mount.jsx --bundle --minify --jsx=automatic --loader:.css=empty \
//     --define:process.env.NODE_ENV='"production"' --outfile=js/galaxy.js
import { createRoot } from 'react-dom/client';
import Galaxy from './Galaxy';

// Embedded frames share their parent's background. Without WebGL2 the page keeps its own colour.
if (window.top === window && document.createElement('canvas').getContext('webgl2')) {
  const phone = window.matchMedia('(max-width: 700px)').matches;
  const mouse = window.matchMedia('(pointer: fine)').matches;
  const root = document.createElement('div');
  root.className = 'bloom-galaxy';
  root.setAttribute('aria-hidden', 'true');
  document.body.prepend(root);
  // Inline so it wins over each page's own !important backgrounds and the stars show through.
  document.documentElement.style.setProperty('background', '#000', 'important');
  document.body.style.setProperty('background', 'transparent', 'important');
  document.documentElement.classList.add('has-galaxy');
  createRoot(root).render(
    <Galaxy density={1} glowIntensity={0.3} flareIntensity={1} starSpeed={0.5} mouseRepulsion
      clickWarp={mouse} layers={phone ? 3 : 4} dpr={1} />
  );
}
