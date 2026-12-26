// Home page About logo. Rebuild js/metallic-logo.js after editing:
//   npm i --no-save react react-dom esbuild
//   npx esbuild src/metallic-paint/mount.jsx --bundle --minify --jsx=automatic --loader:.css=empty \
//     --define:process.env.NODE_ENV='"production"' --outfile=js/metallic-logo.js
import { createRoot } from 'react-dom/client';
import MetallicPaint from './MetallicPaint';

const mark = document.querySelector('#about .bloom-about-mark');
const image = mark?.querySelector('img');

// The plain logo stays when WebGL2 is unavailable. Mounting waits until the logo is in view,
// so the pour-in intro is seen.
if (image && 'IntersectionObserver' in window && document.createElement('canvas').getContext('webgl2')) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const root = document.createElement('div');
    root.className = 'bloom-metal';
    mark.append(root);
    mark.classList.add('has-metal');
    createRoot(root).render(<MetallicPaint imageSrc={image.getAttribute('src')} scale={0.72} />);
  }, { threshold: 0.25 });
  observer.observe(mark);
}
