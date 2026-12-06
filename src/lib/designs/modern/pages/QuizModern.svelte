<script lang="ts">
  import { Tween } from 'svelte/motion'
  import { cubicOut } from 'svelte/easing'
  import AudioLines from '@lucide/svelte/icons/audio-lines'
  import Check from '@lucide/svelte/icons/check'
  import Circle from '@lucide/svelte/icons/circle'
  import Headphones from '@lucide/svelte/icons/headphones'
  import LoaderCircle from '@lucide/svelte/icons/loader-circle'
  import Music from '@lucide/svelte/icons/music'
  import RefreshCw from '@lucide/svelte/icons/refresh-cw'
  import Share from '@lucide/svelte/icons/share'
  import Smartphone from '@lucide/svelte/icons/smartphone'
  import X from '@lucide/svelte/icons/x'
  import Ring from '$lib/quiz/Ring.svelte'
  import { ERROR_ICONS } from '$lib/quiz/icons'
  import { enter, prefersReducedMotion } from '$lib/quiz/motion'
  import {
    ERROR_COPY,
    OPTION_LETTERS,
    STEP_LABELS,
    clipsDetail,
    downloadDetail,
    formatEndDate,
    keyHint,
    quizFacts,
  } from '$lib/quiz/copy'
  import { LOAD_STEPS, NAME_MAX, type QuizGame, type ShareOutcome } from '$lib/quiz/state.svelte'

  let { game }: { game: QuizGame } = $props()

  let shareOutcome = $state<ShareOutcome | null>(null)

  const reduced = prefersReducedMotion()
  const shownPoints = new Tween(0, { duration: reduced ? 0 : 450, easing: cubicOut })
  const shownScore = new Tween(0, { duration: reduced ? 0 : 1200, easing: cubicOut })

  $effect(() => {
    shownPoints.target = game.runningScore
  })
  $effect(() => {
    if (game.phase === 'score') shownScore.target = game.finalScore
  })

  const focus = (node: HTMLElement) => {
    node.focus({ preventScroll: true })
  }

  function stepState(i: number) {
    const current = game.phase === 'loading' ? game.stepIndex() : LOAD_STEPS.length
    return i < current ? 'done' : i === current ? 'active' : 'pending'
  }

  function stepDetail(i: number) {
    const s = stepState(i)
    if (s === 'pending') return ''
    if (LOAD_STEPS[i] === 'download') return downloadDetail(game.received, game.total)
    if (LOAD_STEPS[i] === 'prepare' && game.clipCount)
      return clipsDetail(game.clipsReady, game.clipCount)
    return ''
  }

  async function share() {
    shareOutcome = await game.share()
  }

  let m = $derived(game.manifest)
  let q = $derived(game.question)
  let feedback = $derived.by(() => {
    if (!q || game.picked === null) return ''
    const pts = game.points[game.index] ?? 0
    if (game.picked === -1) return `Time’s up. The answer was ${q.options[q.correct].title}.`
    if (game.picked === q.correct) return `Right, ${pts} points.`
    return `Not quite. The answer was ${q.options[q.correct].title}.`
  })
</script>

<div class="mq">
  <header class="mq-top">
    <a href="/" class="brand" aria-label="Synara home">
      <img src="/brand/app-icon-fg.svg" alt="" draggable="false" width="28" height="28" />
      <span>Synara</span>
    </a>
    {#if game.phase === 'question' && m}
      <p class="mq-progress">
        <span>Question {game.index + 1} of {game.questionCount}</span>
        <span class="mq-sep" aria-hidden="true">·</span>
        <span class="tabular" aria-hidden="true">{Math.round(shownPoints.current)} pts</span>
        <span class="sr-only">{game.runningScore} points</span>
      </p>
      <ol class="mq-segments" aria-hidden="true">
        {#each m.questions, i}
          <li data-state={i < game.index ? 'done' : i === game.index ? 'now' : 'next'}></li>
        {/each}
      </ol>
    {:else}
      <span class="mq-kicker">Friend quiz</span>
    {/if}
  </header>

  <main class="mq-stage">
    {#if game.phase === 'loading' || game.phase === 'ready'}
      {@const ready = game.phase === 'ready'}
      <section class="mq-screen mq-split" aria-labelledby="m-quiz-h" aria-busy={!ready}>
        <div class="mq-visual">
          <Ring
            value={game.progress}
            size={176}
            stroke={8}
            tone={ready ? 'ok' : 'accent'}
            class="mq-load-ring"
          >
            <span class="mq-ring-core" class:ready aria-hidden="true"><AudioLines /></span>
          </Ring>
        </div>
        <div class="mq-body">
          {#key ready}
            <div class="mq-head mq-phone-center" {@attach ready && enter({ y: 12, duration: 300 })}>
              <h1 id="m-quiz-h" class="mq-title mq-title-xl">
                {ready && m ? `${m.displayName}’s quiz is ready` : 'Opening a friend’s quiz'}
              </h1>
              <p class="mq-sub">
                {ready && m
                  ? quizFacts(m.questions.length, m.clipSeconds)
                  : 'Getting every clip ready first, so nothing stops mid-question.'}
              </p>
            </div>
          {/key}
          <ol class="mq-group mq-steps">
            {#each LOAD_STEPS as step, i (step)}
              {@const s = stepState(i)}
              <li class="mq-row" data-state={s} aria-current={s === 'active' ? 'step' : undefined}>
                <span class="mq-step-ico" aria-hidden="true">
                  {#if s === 'done'}<span class="mq-tick"><Check /></span
                    >{:else if s === 'active'}<LoaderCircle class="spin" />{:else}<Circle />{/if}
                </span>
                <span class="mq-step-label">{STEP_LABELS[step]}</span>
                <span class="mq-step-detail">{stepDetail(i)}</span>
              </li>
            {/each}
          </ol>
          {#if ready}
            <button
              class="key key-primary key-lg mq-cta"
              onclick={() => game.letsGo()}
              {@attach enter({ y: 20, duration: 400, easing: '--ease-spring' })}>Let’s go</button
            >
          {/if}
        </div>
      </section>
    {:else if game.phase === 'name' && m}
      <section class="mq-screen mq-split" aria-labelledby="m-quiz-h" {@attach enter()}>
        <div class="mq-visual">
          <div class="mq-art" aria-hidden="true">
            <span class="mq-art-tile a"><Music /></span>
            <span class="mq-art-tile b"><Headphones /></span>
            <span class="mq-art-disc"><span>?</span></span>
          </div>
        </div>
        <div class="mq-body">
          <div class="mq-head mq-phone-center">
            <p class="mq-eyebrow">{m.displayName} challenged you</p>
            <h1 id="m-quiz-h" class="mq-title mq-title-xl">{m.title}</h1>
            <p class="mq-sub">
              {quizFacts(m.questions.length, m.clipSeconds)} · turn your sound on
            </p>
          </div>
          <form
            class="mq-form"
            onsubmit={(e) => {
              e.preventDefault()
              game.begin()
            }}
          >
            <label class="mq-label" for="m-quiz-name">Your name</label>
            <input
              id="m-quiz-name"
              class="mq-input"
              type="text"
              autocomplete="nickname"
              enterkeyhint="go"
              required
              maxlength={NAME_MAX}
              placeholder="So {m.displayName} knows who played"
              bind:value={game.name}
              {@attach focus}
            />
            <div class="mq-submit">
              <button type="submit" class="key key-primary key-lg" disabled={!game.nameValid}
                >Start quiz</button
              >
              <span class="mq-hint" aria-hidden="true">or press Enter</span>
            </div>
          </form>
          <p class="mq-note">
            Your name and score go to {m.displayName}’s leaderboard. No account, no tracking.
          </p>
          {#if game.deepLink}
            <a href={game.deepLink} class="key key-quiet mq-app-link">
              <Smartphone class="size-4.5" aria-hidden="true" />Have Synara? Open in the app
            </a>
          {/if}
        </div>
      </section>
    {:else if game.phase === 'question' && m && q}
      {#key game.index}
        <section
          class="mq-screen mq-split mq-question"
          aria-labelledby="m-quiz-h"
          {@attach enter()}
        >
          <div class="mq-visual">
            <Ring
              value={game.countdown}
              size={188}
              stroke={8}
              smooth={game.reducedMotion}
              tone={game.answered ? (game.picked === q.correct ? 'ok' : 'warn') : 'accent'}
              class="mq-q-ring"
            >
              <span class="mq-count">
                <AudioLines class="mq-count-ico" aria-hidden="true" />
                <span class="tabular" aria-hidden="true">{game.secondsLeft} s</span>
              </span>
            </Ring>
          </div>
          <div class="mq-body">
            <div class="mq-head mq-phone-center">
              <h1 id="m-quiz-h" class="mq-title mq-title-xl" tabindex="-1" {@attach focus}>
                {q.prompt}
              </h1>
              <p class="mq-sub">
                Faster answers score more.<span class="mq-fine"
                  >{` ${keyHint(q.options.length)}`}</span
                >
              </p>
            </div>
            <ul class="mq-options" class:grid2={q.options.length % 2 === 0}>
              {#each q.order as original, i (original)}
                {@const option = q.options[original]}
                {@const right = game.answered && original === q.correct}
                {@const wrong = game.answered && original === game.picked && original !== q.correct}
                {@const cover = game.url(option.cover)}
                <li {@attach enter({ y: 18, duration: 300, delay: 120 + i * 60 })}>
                  <button
                    class="mq-option"
                    class:right
                    class:wrong
                    class:picked={game.picked === original}
                    data-quiz-option
                    aria-disabled={game.answered || !game.clipStarted}
                    aria-pressed={game.picked === original}
                    aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}
                    onclick={() => game.pick(original)}
                  >
                    {#if i < 9}<span class="mq-num" aria-hidden="true">{i + 1}</span>{/if}
                    {#if cover}
                      <img src={cover} alt="" class="mq-cover" draggable="false" />
                    {:else}
                      <span class="mq-letter" class:keyed={i < 9} aria-hidden="true"
                        >{OPTION_LETTERS[i] ?? i + 1}</span
                      >
                    {/if}
                    <span class="mq-option-text">
                      <span class="mq-option-title">{option.title}</span>
                      {#if option.artist}<span class="mq-option-artist">{option.artist}</span>{/if}
                    </span>
                    {#if right}
                      <span class="mq-mark">
                        <span class="mq-pop"
                          ><Check class="size-5" aria-label="Right answer" /></span
                        >
                        {#if game.picked === original}<span class="tabular"
                            >+{game.points[game.index]}</span
                          ><span class="mq-float" aria-hidden="true"
                            >+{game.points[game.index]}</span
                          >{/if}
                      </span>
                    {:else if wrong}
                      <span class="mq-mark"
                        ><span class="mq-pop"><X class="size-5" aria-label="Wrong" /></span></span
                      >
                    {/if}
                  </button>
                </li>
              {/each}
            </ul>
            <p class="sr-only" aria-live="polite">{feedback}</p>
            <div class="mq-next">
              {#if game.answered}
                <button
                  class="key key-primary key-lg mq-cta"
                  onclick={() => game.next()}
                  {@attach enter({ y: 12, duration: 300 })}
                  >{game.isLast ? 'See my score' : 'Next question'}</button
                >
              {/if}
            </div>
          </div>
        </section>
      {/key}
    {:else if game.phase === 'score' && m}
      <section class="mq-screen mq-split mq-result" aria-labelledby="m-quiz-h" {@attach enter()}>
        <div class="mq-body mq-score-main">
          <div class="mq-head mq-phone-center">
            <p class="mq-eyebrow">Nice one, {game.name}</p>
            <h1 id="m-quiz-h" class="mq-score" tabindex="-1" {@attach focus}>
              <span class="tabular" aria-hidden="true">{Math.round(shownScore.current)}</span>
              <span class="sr-only">{game.finalScore} points</span>
            </h1>
            <p class="mq-score-sub">
              points · {game.finalRight} of {game.questionCount} right
            </p>
          </div>
          <ol class="mq-dots" aria-label="Your answers">
            {#each m.questions, i}
              {@const ok = game.wasRight(i)}
              <li
                data-state={ok ? 'right' : 'wrong'}
                {@attach enter({ transform: 'scaleX(0)', duration: 300, delay: 300 + i * 80 })}
              >
                <span class="sr-only">Question {i + 1}: {ok ? 'right' : 'wrong'}</span>
              </li>
            {/each}
          </ol>
        </div>
        <div class="mq-body mq-score-side">
          <div
            class="mq-group mq-status"
            aria-live="polite"
            {@attach enter({ y: 20, duration: 450, delay: 1250 })}
          >
            {#if game.submit === 'sent'}
              <span class="mq-status-ico ok" aria-hidden="true"><Check /></span>
              <div>
                <p class="mq-status-title">Sent to {m.displayName}</p>
                <p class="mq-status-body">Your score is on {m.displayName}’s leaderboard.</p>
              </div>
            {:else if game.submit === 'failed' && game.submitError}
              {@const copy = ERROR_COPY[game.submitError]}
              {@const Icon = ERROR_ICONS[game.submitError]}
              <span class="mq-status-ico warn" aria-hidden="true"><Icon /></span>
              <div class="flex-1">
                <p class="mq-status-title">
                  {game.submitError === 'offline' ? 'Your score didn’t send' : copy.title}
                </p>
                <p class="mq-status-body">{copy.body}</p>
                {#if game.canRetrySubmit}
                  <button class="key key-sm mt-3" onclick={() => game.sendResult()}>
                    <RefreshCw class="size-4" aria-hidden="true" />Try again
                  </button>
                {/if}
              </div>
            {:else}
              <span class="mq-status-ico" aria-hidden="true"><LoaderCircle class="spin" /></span>
              <div>
                <p class="mq-status-title">Sending to {m.displayName}</p>
                <p class="mq-status-body">Adding your score to the leaderboard.</p>
              </div>
            {/if}
          </div>
          <div class="mq-cta mq-cta-group">
            <button class="key key-primary key-lg mq-wide" onclick={share}>
              <Share class="size-4.5" aria-hidden="true" />Share my score
            </button>
            <p class="mq-note" aria-live="polite">
              {#if shareOutcome === 'copied'}Copied to the clipboard.{:else if shareOutcome === 'failed'}Couldn’t
                share or copy from this browser.{:else}This quiz ends on {formatEndDate(
                  m.expiresAt
                )}.{/if}
            </p>
          </div>
        </div>
      </section>
    {:else if game.phase === 'error' && game.error}
      {@const copy = ERROR_COPY[game.error]}
      {@const Icon = ERROR_ICONS[game.error]}
      {@const primary = copy.retry || (copy.openInApp && game.deepLink)}
      <section class="mq-screen mq-error" aria-labelledby="m-quiz-h">
        <div class="mq-error-main">
          <span class="mq-error-ico" aria-hidden="true"><Icon /></span>
          <h1 id="m-quiz-h" class="mq-title mq-title-xl" tabindex="-1" {@attach focus}>
            {copy.title}
          </h1>
          <p class="mq-sub">{copy.body}</p>
        </div>
        <div class="mq-actions">
          {#if copy.retry}
            <button class="key key-primary key-lg" onclick={() => game.retry()}>Try again</button>
          {/if}
          {#if copy.openInApp && game.deepLink}
            <a href={game.deepLink} class="key key-primary key-lg">Open in Synara</a>
          {/if}
          <a href="/" class="key key-lg" class:key-quiet={primary}>Synara home</a>
        </div>
      </section>
    {/if}
  </main>
</div>

<style>
  .mq {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    background: var(--m-grouped-bg);
    color: var(--color-ink);
  }
  .mq-top,
  .mq-stage {
    width: 100%;
    max-width: 30rem;
    margin-inline: auto;
    padding-inline: var(--gutter);
  }
  .mq-top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 1rem;
    row-gap: 0.625rem;
    padding-top: 1.25rem;
  }
  .brand {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--color-ink);
    font-family: var(--font-display);
    font-size: var(--ios-headline-size);
    font-weight: 700;
    letter-spacing: -0.02em;
    border-radius: var(--radius-tight);
  }
  .brand img {
    width: 1.75rem;
    height: 1.75rem;
  }
  .mq-kicker {
    font-size: var(--ios-footnote-size);
    font-weight: 600;
    color: var(--color-muted);
  }
  .mq-progress {
    grid-column: 1 / -1;
    display: flex;
    justify-content: space-between;
    gap: 0.4em;
    margin-top: 0.5rem;
    font-size: var(--ios-subheadline-size);
    font-weight: 600;
    color: var(--color-muted);
  }
  .mq-sep {
    display: none;
  }
  .mq-segments,
  .mq-dots {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 4px;
  }
  .mq-segments {
    grid-column: 1 / -1;
  }
  .mq-segments li {
    height: 4px;
    border-radius: 2px;
    background: var(--m-fill-strong);
    transition: background-color var(--m-dur-control) var(--m-ease-out);
  }
  .mq-segments li[data-state='done'] {
    background: var(--color-ink);
  }
  .mq-segments li[data-state='now'] {
    background: var(--color-accent);
  }

  .mq-stage {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding-block: 1.5rem 2rem;
  }
  .mq-screen {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  .mq-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    min-width: 0;
  }
  .mq-visual {
    display: flex;
    justify-content: center;
    margin-top: 0.5rem;
    --ring-track: var(--m-fill-strong);
  }
  .mq-phone-center {
    text-align: center;
    justify-items: center;
  }
  .mq-ring-core {
    display: grid;
    place-items: center;
    width: 73%;
    height: 73%;
    border-radius: 50%;
    background: var(--m-grouped-bg-2);
    color: var(--color-accent-ink);
    transition: color var(--m-dur-control) var(--m-ease-out);
  }
  .mq-ring-core.ready {
    color: var(--color-ok);
  }
  .mq-ring-core :global(svg) {
    width: 34%;
    height: 34%;
    stroke-width: 1.75;
  }
  .mq-head {
    display: grid;
    gap: 0.375rem;
  }
  .mq-title {
    font-family: var(--font-display);
    font-size: var(--ios-title1-size);
    line-height: var(--ios-title1-leading);
    font-weight: 700;
    letter-spacing: -0.015em;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
  .mq-title:focus {
    outline: none;
  }
  .mq-eyebrow {
    font-size: var(--ios-subheadline-size);
    font-weight: 600;
    color: var(--color-accent-ink);
  }
  .mq-sub {
    font-size: var(--ios-subheadline-size);
    line-height: 1.45;
    color: var(--color-muted);
  }
  .mq-note {
    font-size: var(--ios-footnote-size);
    line-height: 1.45;
    color: var(--color-muted);
    text-align: center;
  }
  .mq-fine {
    display: none;
  }
  @media (hover: hover) and (pointer: fine) {
    .mq-fine {
      display: inline;
    }
  }
  .mq-wide {
    width: 100%;
  }
  .mq-cta {
    width: 100%;
    margin-top: auto;
  }
  .mq-cta-group {
    display: grid;
    gap: 0.75rem;
  }
  .tabular {
    font-variant-numeric: tabular-nums;
  }

  .mq-group {
    list-style: none;
    margin: 0;
    padding: 0;
    border-radius: var(--m-radius-group);
    background: var(--m-grouped-bg-2);
  }
  .mq-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 2.875rem;
    padding: 0.5rem 1rem;
  }
  .mq-row + .mq-row::before {
    content: '';
    position: absolute;
    top: 0;
    left: 3rem;
    right: 0;
    height: 1px;
    background: var(--color-line);
  }
  .mq-step-ico {
    display: grid;
    place-items: center;
    width: 1.375rem;
    height: 1.375rem;
    color: var(--color-faint);
  }
  .mq-step-ico :global(svg) {
    width: 1.25rem;
    height: 1.25rem;
  }
  .mq-tick {
    display: grid;
    place-items: center;
    animation: mq-pop 220ms var(--m-ease-out) both;
  }
  .mq-row[data-state='done'] .mq-step-ico {
    color: var(--color-ok);
  }
  .mq-row[data-state='active'] .mq-step-ico {
    color: var(--color-accent-ink);
  }
  .mq-step-label {
    flex: 1;
    font-size: var(--ios-body-size);
    color: var(--color-muted);
  }
  .mq-row:not([data-state='pending']) .mq-step-label {
    color: var(--color-ink);
  }
  .mq-row[data-state='active'] .mq-step-label {
    font-weight: 600;
  }
  .mq-step-detail {
    font-size: var(--ios-footnote-size);
    font-variant-numeric: tabular-nums;
    color: var(--color-muted);
  }
  .mq :global(.spin) {
    animation: mq-spin 0.9s linear infinite;
  }

  .mq-art {
    position: relative;
    width: 13em;
    height: 10.5em;
    font-size: 1rem;
  }
  .mq-art-tile,
  .mq-art-disc {
    position: absolute;
    top: 1.5em;
    display: grid;
    place-items: center;
    width: 7.5em;
    height: 7.5em;
  }
  .mq-art-tile {
    border-radius: 1em;
    padding: 1em;
  }
  .mq-art-tile :global(svg) {
    width: 2.25em;
    height: 2.25em;
    stroke-width: 1.75;
  }
  .mq-art-tile.a {
    left: 0;
    place-items: end start;
    transform: rotate(-10deg);
    background: var(--m-tertiary-container);
    color: var(--m-on-tertiary-container);
  }
  .mq-art-tile.b {
    right: 0;
    place-items: end end;
    transform: rotate(9deg);
    background: var(--m-secondary-container);
    color: var(--m-on-secondary-container);
  }
  .mq-art-disc {
    top: 0;
    left: 2.75em;
    border-radius: 50%;
    background: var(--color-accent);
    color: var(--color-on-accent);
    box-shadow: 0 0 0 0.375em var(--m-grouped-bg);
    font-family: var(--font-display);
    font-weight: 800;
  }
  .mq-art-disc span {
    font-size: 3em;
    line-height: 1;
  }

  .mq-form {
    display: grid;
    gap: 0.625rem;
    margin-top: auto;
  }
  .mq-label {
    padding-inline: 1rem;
    font-size: var(--ios-footnote-size);
    font-weight: 600;
    color: var(--color-muted);
  }
  .mq-input {
    min-height: 3.25rem;
    padding: 0 1rem;
    border-radius: var(--radius-key);
    border: 1px solid var(--color-line);
    background: var(--m-grouped-bg-2);
    color: var(--color-ink);
    font: inherit;
    font-size: var(--ios-body-size);
    font-weight: 500;
  }
  .mq-input::placeholder {
    color: var(--color-faint);
  }
  .mq-input:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 1px;
  }
  .mq-submit {
    display: grid;
  }
  .mq-hint {
    font-size: var(--ios-footnote-size);
    color: var(--color-muted);
  }
  .mq-submit .mq-hint {
    display: none;
  }
  .mq-app-link {
    align-self: center;
  }

  .mq-count {
    display: grid;
    justify-items: center;
    gap: 0.375rem;
    font-family: var(--font-display);
    font-size: var(--ios-title1-size);
    font-weight: 700;
    color: var(--color-ink);
  }
  .mq-count :global(.mq-count-ico) {
    width: 2.25rem;
    height: 2.25rem;
    color: var(--color-accent-ink);
  }

  .mq-options {
    list-style: none;
    margin: auto 0 0;
    padding: 0;
    display: grid;
    gap: 0.625rem;
  }
  .mq-option {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 3.5rem;
    padding: 0.5rem 1rem 0.5rem 0.625rem;
    border-radius: var(--radius-key);
    border: 1.5px solid transparent;
    background: var(--m-grouped-bg-2);
    color: var(--color-ink);
    text-align: left;
    cursor: pointer;
    transition:
      background-color var(--m-dur-press) var(--m-ease-out),
      border-color var(--m-dur-press) var(--m-ease-out),
      transform var(--m-dur-press) var(--ease-spring);
  }
  .mq-option:hover:not([aria-disabled='true']) {
    background: var(--m-grouped-bg-3);
  }
  .mq-option:active:not([aria-disabled='true']) {
    transform: scale(0.97);
  }
  .mq-option:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 2px;
  }
  .mq-option[aria-disabled='true'] {
    cursor: default;
  }
  .mq-option.picked {
    animation: mq-tap 240ms var(--ease-spring);
  }
  .mq-option.right {
    border-color: var(--color-ok);
    background: color-mix(in oklab, var(--color-ok) 16%, var(--m-grouped-bg-2));
  }
  .mq-option.wrong {
    border-color: var(--color-warn);
    background: color-mix(in oklab, var(--color-warn) 14%, var(--m-grouped-bg-2));
    animation: mq-shake 360ms ease-in-out;
  }
  .mq-num,
  .mq-letter,
  .mq-cover {
    flex: none;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 0.5rem;
  }
  .mq-num {
    display: none;
    place-items: center;
    width: 1.875rem;
    height: 1.875rem;
    border: 1px solid var(--color-line-strong);
    color: var(--color-muted);
    font-size: var(--ios-footnote-size);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  @media (hover: hover) and (pointer: fine) {
    .mq-num {
      display: grid;
    }
    .mq-letter.keyed {
      display: none;
    }
  }
  .mq-letter {
    display: grid;
    place-items: center;
    background: var(--m-tint-fill);
    color: var(--color-accent-ink);
    font-size: var(--ios-subheadline-size);
    font-weight: 700;
  }
  .mq-cover {
    object-fit: cover;
    background: var(--m-grouped-bg-3);
  }
  .mq-option-text {
    flex: 1;
    min-width: 0;
    display: grid;
  }
  .mq-option-title {
    font-size: var(--ios-body-size);
    font-weight: 600;
    overflow-wrap: break-word;
  }
  .mq-option-artist {
    font-size: var(--ios-subheadline-size);
    color: var(--color-muted);
    overflow-wrap: break-word;
  }
  .mq-mark {
    position: relative;
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: var(--ios-subheadline-size);
    font-weight: 700;
  }
  .mq-pop {
    display: grid;
    animation: mq-pop 220ms var(--m-ease-out) both;
  }
  .mq-float {
    position: absolute;
    right: 0;
    bottom: 100%;
    pointer-events: none;
    animation: mq-float 900ms var(--m-ease-out) both;
  }
  .right .mq-mark {
    color: var(--color-ok);
  }
  .wrong .mq-mark {
    color: var(--color-warn);
  }
  .mq-next {
    min-height: 3.25rem;
    display: flex;
    flex-direction: column;
  }
  .mq-question .mq-options {
    margin-top: auto;
  }

  .mq-score {
    font-family: var(--font-display);
    font-size: clamp(4.5rem, 3rem + 8vw, 6rem);
    line-height: 1;
    font-weight: 800;
    letter-spacing: -0.04em;
    margin-top: 0.25rem;
  }
  .mq-score:focus {
    outline: none;
  }
  .mq-score-sub {
    font-size: var(--ios-title3-size);
    font-weight: 600;
  }
  .mq-score-main {
    flex: none;
  }
  .mq-dots li {
    height: 8px;
    border-radius: 4px;
    background: var(--color-ok);
    transform-origin: left center;
  }
  .mq-dots li[data-state='wrong'] {
    background: var(--color-warn);
  }
  .mq-status {
    display: flex;
    align-items: flex-start;
    gap: 0.875rem;
    padding: 0.875rem 1rem;
  }
  .mq-status-ico {
    flex: none;
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 50%;
    background: var(--m-grouped-bg-3);
    color: var(--color-muted);
  }
  .mq-status-ico.ok {
    background: color-mix(in oklab, var(--color-ok) 20%, transparent);
    color: var(--color-ok);
  }
  .mq-status-ico.warn {
    background: color-mix(in oklab, var(--color-warn) 18%, transparent);
    color: var(--color-warn);
  }
  .mq-status-ico :global(svg) {
    width: 1.125rem;
    height: 1.125rem;
  }
  .mq-status-title {
    font-size: var(--ios-body-size);
    font-weight: 600;
  }
  .mq-status-body {
    margin-top: 0.125rem;
    font-size: var(--ios-subheadline-size);
    color: var(--color-muted);
  }

  .mq-error {
    align-items: center;
    text-align: center;
  }
  .mq-error-main {
    display: grid;
    justify-items: center;
    gap: 0.625rem;
    max-width: 30rem;
    margin-block: auto;
  }
  .mq-error-ico {
    display: grid;
    place-items: center;
    width: 6rem;
    height: 6rem;
    margin-bottom: 0.875rem;
    border-radius: 50%;
    background: var(--m-grouped-bg-2);
    color: var(--color-accent-ink);
  }
  .mq-error-ico :global(svg) {
    width: 2.5rem;
    height: 2.5rem;
    stroke-width: 1.6;
  }
  .mq-actions {
    display: grid;
    gap: 0.625rem;
    width: 100%;
  }

  @media (min-width: 56.25rem) {
    .mq-top,
    .mq-stage {
      max-width: 80rem;
      padding-inline: 3rem;
    }
    .mq-top {
      padding-top: 2rem;
      row-gap: 1rem;
    }
    .mq-progress {
      grid-column: 2;
      margin-top: 0;
      font-size: var(--ios-subheadline-size);
      color: var(--color-ink);
    }
    .mq-sep {
      display: inline;
    }
    .mq-segments {
      gap: 6px;
    }
    .mq-segments li {
      height: 5px;
      border-radius: 3px;
    }
    .mq-stage {
      padding-block: 2rem 3rem;
    }
    .mq-split {
      display: grid;
      grid-template-columns: auto minmax(0, 28rem);
      justify-content: center;
      align-content: center;
      align-items: center;
      column-gap: clamp(3rem, 7vw, 6.5rem);
    }
    .mq-visual {
      margin: 0;
    }
    .mq-body {
      flex: none;
    }
    .mq-phone-center {
      text-align: left;
      justify-items: start;
    }
    .mq-title-xl {
      font-size: clamp(2.25rem, 1rem + 2.6vw, 3rem);
      line-height: 1.06;
      letter-spacing: -0.02em;
    }
    .mq-sub {
      font-size: var(--ios-body-size);
    }
    .mq-cta {
      width: auto;
      min-width: 13.75rem;
      align-self: flex-start;
      margin-top: 0.5rem;
    }
    .mq-split :global(.mq-load-ring) {
      --ring-size: 18.75rem;
    }
    .mq-art {
      font-size: 1.75rem;
    }
    .mq-form {
      margin-top: 0.75rem;
    }
    .mq-submit {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-top: 0.25rem;
    }
    .mq-submit .key {
      min-width: 11rem;
    }
    .mq-note {
      text-align: left;
    }
    .mq-app-link {
      align-self: flex-start;
      margin-inline-start: -1.25rem;
    }

    .mq-question {
      grid-template-columns: auto minmax(0, 35rem);
    }
    .mq-question :global(.mq-q-ring) {
      --ring-size: 20rem;
    }
    .mq-count {
      font-size: 2.5rem;
      gap: 0.75rem;
    }
    .mq-count :global(.mq-count-ico) {
      width: 4rem;
      height: 4rem;
    }
    .mq-question .mq-options {
      margin-top: 0.75rem;
    }
    .mq-options.grid2 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
    }
    .mq-option {
      min-height: 4.75rem;
      padding: 0.75rem 1rem;
      border-radius: 1.125rem;
    }
    .mq-next {
      min-height: 3.75rem;
      padding-top: 0.5rem;
    }
    .mq-next .mq-cta {
      margin-top: 0;
    }

    .mq-result {
      grid-template-columns: minmax(0, 26rem) minmax(0, 26rem);
    }
    .mq-score {
      font-size: 10.5rem;
      line-height: 0.95;
      letter-spacing: -0.05em;
    }
    .mq-score-sub {
      font-size: var(--ios-title2-size);
    }
    .mq-score-main {
      gap: 1.75rem;
    }
    .mq-dots {
      gap: 6px;
    }
    .mq-dots li {
      height: 10px;
      border-radius: 5px;
    }
    .mq-score-side .mq-cta {
      width: 100%;
      margin-top: 0.25rem;
    }
    .mq-score-side .mq-note {
      text-align: center;
    }
    .mq-status {
      padding: 1.125rem 1.25rem;
    }

    .mq-error {
      justify-content: center;
    }
    .mq-error-main {
      max-width: 40rem;
      margin-block: 0;
    }
    .mq-error-ico {
      width: 7.5rem;
      height: 7.5rem;
    }
    .mq-error-ico :global(svg) {
      width: 3.25rem;
      height: 3.25rem;
    }
    .mq-error .mq-sub {
      max-width: 32rem;
    }
    .mq-actions {
      display: flex;
      justify-content: center;
      width: auto;
      margin-top: 1.75rem;
    }
    .mq-actions .key {
      min-width: 11rem;
    }
  }

  @media (min-width: 56.25rem) and (hover: hover) and (pointer: fine) {
    .mq-submit .mq-hint {
      display: inline;
    }
  }

  @keyframes mq-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @keyframes mq-pop {
    0% {
      transform: scale(0.4);
      opacity: 0;
    }
    70% {
      transform: scale(1.15);
      opacity: 1;
    }
    100% {
      transform: scale(1);
    }
  }
  @keyframes mq-tap {
    50% {
      transform: scale(0.97);
    }
  }
  @keyframes mq-shake {
    20%,
    60% {
      transform: translateX(-6px);
    }
    40%,
    80% {
      transform: translateX(6px);
    }
  }
  @keyframes mq-float {
    0% {
      opacity: 1;
      transform: translateY(0);
    }
    100% {
      opacity: 0;
      transform: translateY(-30px);
    }
  }
</style>
