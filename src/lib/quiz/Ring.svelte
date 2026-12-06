<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    value,
    size = 180,
    stroke = 8,
    tone = 'accent',
    smooth = true,
    class: className = '',
    children,
  }: {
    value: number
    size?: number
    stroke?: number
    tone?: 'accent' | 'ok' | 'warn'
    smooth?: boolean
    class?: string
    children?: Snippet
  } = $props()

  let r = $derived((size - stroke) / 2)
  let circumference = $derived(2 * Math.PI * r)
  let clamped = $derived(Math.min(1, Math.max(0, value)))
</script>

<div class="quiz-ring {className}" style:--ring-px="{size}px">
  <svg viewBox="0 0 {size} {size}" aria-hidden="true">
    <circle class="track" cx={size / 2} cy={size / 2} {r} stroke-width={stroke} fill="none" />
    <circle
      class="bar tone-{tone}"
      class:smooth
      cx={size / 2}
      cy={size / 2}
      {r}
      stroke-width={stroke}
      fill="none"
      stroke-linecap="round"
      stroke-dasharray={circumference}
      stroke-dashoffset={circumference * (1 - clamped)}
      transform="rotate(-90 {size / 2} {size / 2})"
    />
  </svg>
  {#if children}<div class="inner">{@render children()}</div>{/if}
</div>

<style>
  .quiz-ring {
    position: relative;
    flex: none;
    width: var(--ring-size, var(--ring-px));
    height: var(--ring-size, var(--ring-px));
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
  .track {
    stroke: var(--ring-track, var(--color-line));
  }
  .bar {
    stroke: var(--ring-fill, var(--color-accent));
  }
  .bar.smooth {
    transition:
      stroke-dashoffset 240ms var(--m-ease-out, ease-out),
      stroke 240ms;
  }
  .tone-ok {
    stroke: var(--color-ok);
  }
  .tone-warn {
    stroke: var(--color-warn);
  }
  .inner {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    text-align: center;
  }
</style>
