// The wow layer: a heart burst and falling sprinkles. Skipped entirely with reduced motion.
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['var(--coral)', 'var(--berry)', 'var(--gold)', 'var(--coral-soft)', 'var(--white)'];

function particle(parent: Element, className: string, style: Record<string, string>) {
  const el = document.createElement('i');
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  for (const [key, value] of Object.entries(style)) el.style.setProperty(key, value);
  el.addEventListener('animationend', () => el.remove());
  parent.append(el);
}

export function burst(from: Element) {
  if (calm()) return;
  const box = from.getBoundingClientRect();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    particle(document.body, 'burst', {
      left: `${box.left + box.width / 2}px`,
      top: `${box.top + box.height / 2}px`,
      '--x': `${Math.cos(angle) * 46}px`,
      '--y': `${Math.sin(angle) * 46}px`,
    });
  }
}

/** `parent` matters: an open dialog sits above the whole page, so its sprinkles go inside it. */
export function sprinkle(parent: Element) {
  if (calm()) return;
  for (let i = 0; i < 36; i++) {
    particle(parent, 'sprinkle', {
      left: `${Math.random() * 100}vw`,
      background: COLORS[i % COLORS.length],
      '--spin': `${Math.random() * 720 - 360}deg`,
      'animation-delay': `${Math.random() * 0.5}s`,
    });
  }
}
