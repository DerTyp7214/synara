export function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

export interface EnterOptions {
  y?: number
  transform?: string
  delay?: number
  duration?: number
  easing?: string
}

const DEFAULT_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

function resolveEasing(node: HTMLElement, easing: string) {
  if (!easing.startsWith('--')) return easing
  return getComputedStyle(node).getPropertyValue(easing).trim() || DEFAULT_EASE
}

export function enter({
  y = 24,
  transform,
  delay = 0,
  duration = 350,
  easing = DEFAULT_EASE,
}: EnterOptions = {}) {
  return (node: HTMLElement) => {
    if (typeof node.animate !== 'function') return
    const reduced = prefersReducedMotion()
    const frames = reduced
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [
          { opacity: 0, transform: transform ?? `translateY(${y}px)` },
          { opacity: 1, transform: 'none' },
        ]
    const animation = node.animate(frames, {
      duration: reduced ? Math.min(duration, 200) : duration,
      delay: reduced ? 0 : delay,
      easing: reduced ? 'linear' : resolveEasing(node, easing),
      fill: 'backwards',
    })
    return () => animation.cancel()
  }
}
