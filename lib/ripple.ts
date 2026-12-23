import { WAVE_SPEED } from '@/components/ui/CodeField';

/** Lets a click wave run through the page: each [data-ripple] element jumps when the front reaches it */
export function rippleElements(root: HTMLElement | null, x: number, y: number) {
  const amber = `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--signal')})`;
  root?.querySelectorAll<HTMLElement>('[data-ripple]').forEach((el) => {
    const rect = el.getBoundingClientRect();
    const dx = rect.left + rect.width / 2 - x;
    const dy = rect.top + rect.height / 2 - y;
    const distance = Math.hypot(dx, dy) || 1;
    const power = Math.exp(-distance / 900);
    const letter = el.dataset.ripple === 'letter';
    const reach = (letter ? 26 : 7) * power;
    const away = `translate(${(dx / distance) * reach * 0.6}px, ${(dy / distance) * reach * 0.6 - reach * 0.6}px)`;
    const back = `translate(${(-dx / distance) * reach * 0.2}px, ${reach * 0.22}px)`;
    const flash = letter && power > 0.3 ? { color: amber } : {};
    el.animate(
      [{ transform: 'none' }, { transform: away, ...flash, offset: 0.24 }, { transform: back, offset: 0.58 }, { transform: 'none' }],
      { duration: 720, delay: (distance / WAVE_SPEED) * 1000, easing: 'ease-out' }
    );
  });
}
