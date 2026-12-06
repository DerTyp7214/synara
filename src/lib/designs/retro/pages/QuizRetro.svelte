<script lang="ts">
  import { Tween } from 'svelte/motion'
  import { cubicOut } from 'svelte/easing'
  import RefreshCw from '@lucide/svelte/icons/refresh-cw'
  import Share from '@lucide/svelte/icons/share'
  import Smartphone from '@lucide/svelte/icons/smartphone'
  import Logo_LONG from '$lib/components/Logo_LONG.svelte'
  import Ring from '$lib/quiz/Ring.svelte'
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

  const screen = { y: 12, duration: 300, easing: '--ease-out-soft' }

  const focus = (node: HTMLElement) => {
    node.focus({ preventScroll: true })
  }

  function stepState(i: number) {
    const current = game.phase === 'loading' ? game.stepIndex() : LOAD_STEPS.length
    return i < current ? 'done' : i === current ? 'active' : 'pending'
  }

  function stepDetail(i: number) {
    if (stepState(i) === 'pending') return ''
    if (LOAD_STEPS[i] === 'download') return downloadDetail(game.received, game.total)
    if (LOAD_STEPS[i] === 'prepare' && game.clipCount)
      return clipsDetail(game.clipsReady, game.clipCount)
    return ''
  }

  async function share() {
    shareOutcome = await game.share()
  }

  const pad = (n: number, width: number) => String(n).padStart(width, '0')

  function segmentState(i: number) {
    if (!m) return 'next'
    if (i === game.index && game.phase === 'question') return game.answered ? answerState(i) : 'now'
    if (i < game.answers.length) return answerState(i)
    return 'next'
  }

  function answerState(i: number) {
    return game.wasRight(i) ? 'right' : 'wrong'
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

<div class="rq">
  <header class="rq-top">
    <a href="/" class="brand" aria-label="Synara home"><Logo_LONG class="text-[0.95rem]" /></a>
    {#if game.phase === 'question' && m}
      <p class="lcd rq-readout">
        <span aria-hidden="true"
          ><span class="lcd-dim">Q</span>
          <span class="lcd-dots">{pad(game.index + 1, 2)}/{pad(game.questionCount, 2)}</span></span
        >
        <span aria-hidden="true"
          ><span class="lcd-dots">{pad(Math.round(shownPoints.current), 4)}</span>
          <span class="lcd-dim">pts</span></span
        >
        <span class="sr-only"
          >Question {game.index + 1} of {game.questionCount}, {game.runningScore} points so far</span
        >
      </p>
      <ol class="rq-segments" aria-hidden="true">
        {#each m.questions, i}
          <li data-state={segmentState(i)}></li>
        {/each}
      </ol>
    {:else}
      <span class="legend">Friend quiz</span>
    {/if}
  </header>

  <main class="rq-stage">
    {#if game.phase === 'loading' || game.phase === 'ready'}
      {@const ready = game.phase === 'ready'}
      <section class="module rq-panel" aria-labelledby="r-quiz-h" aria-busy={!ready}>
        <div class="module-head">
          <span class="legend">Input</span>
          <span class="legend inline-flex items-center gap-2"
            ><span class="led" class:on={!ready} class:ok={ready} aria-hidden="true"></span>{ready
              ? 'Ready'
              : 'Loading'}</span
          >
        </div>
        <div class="module-body rq-body rq-split">
          <div class="rq-visual well">
            <Ring
              value={game.progress}
              size={164}
              stroke={7}
              tone={ready ? 'ok' : 'accent'}
              class="rq-load-ring"
            >
              <span class="lcd rq-ring-lcd" aria-hidden="true">
                <span class="lcd-dots">{Math.round(game.progress * 100)}</span><span class="lcd-dim"
                  >%</span
                >
              </span>
            </Ring>
          </div>
          <div class="rq-col">
            {#key ready}
              <div {@attach ready && enter({ y: 6, duration: 240, easing: '--ease-out-soft' })}>
                <h1 id="r-quiz-h" class="h-title rq-title-xl">
                  {ready && m ? `${m.displayName}’s quiz is ready` : 'Opening a friend’s quiz'}
                </h1>
                <p class="meta mt-2">
                  {ready && m
                    ? quizFacts(m.questions.length, m.clipSeconds)
                    : 'Getting every clip ready first, so nothing stops mid-question.'}
                </p>
              </div>
            {/key}
            <ol class="rq-steps">
              {#each LOAD_STEPS as step, i (step)}
                {@const s = stepState(i)}
                <li data-state={s} aria-current={s === 'active' ? 'step' : undefined}>
                  {#key s}
                    <span
                      class="led"
                      class:on={s === 'active'}
                      class:ok={s === 'done'}
                      class:flash={s === 'done'}
                      aria-hidden="true"
                    ></span>
                  {/key}
                  <span class="rq-step-label">{STEP_LABELS[step]}</span>
                  <span class="readout text-muted">{stepDetail(i)}</span>
                  <span class="sr-only"
                    >{s === 'done' ? 'done' : s === 'active' ? 'in progress' : ''}</span
                  >
                </li>
              {/each}
            </ol>
            {#if ready}
              <button
                class="key key-primary key-lg rq-cta"
                onclick={() => game.letsGo()}
                {@attach enter({ y: 8, duration: 260, easing: '--ease-out-soft' })}>Let’s go</button
              >
            {/if}
          </div>
        </div>
      </section>
    {:else if game.phase === 'name' && m}
      <section class="module rq-panel" aria-labelledby="r-quiz-h" {@attach enter(screen)}>
        <div class="module-head">
          <span class="legend">Challenge</span>
          <span class="legend inline-flex items-center gap-2"
            ><span class="led on" aria-hidden="true"></span>{quizFacts(
              m.questions.length,
              m.clipSeconds
            )}</span
          >
        </div>
        <div class="module-body rq-body rq-split">
          <div class="rq-visual rq-name-visual well" aria-hidden="true">
            <div class="lcd rq-challenge">
              <span class="lcd-dim">From {m.displayName}</span>
              <span class="lcd-dots rq-challenge-q">?</span>
              <span class="lcd-dim">{pad(m.questions.length, 2)} questions</span>
            </div>
          </div>
          <div class="rq-col">
            <div>
              <p class="label text-accent-ink">{m.displayName} challenged you</p>
              <h1 id="r-quiz-h" class="h-title rq-title-xl mt-1">{m.title}</h1>
              <p class="meta mt-2">Turn your sound on.</p>
            </div>
            <form
              class="rq-form"
              onsubmit={(e) => {
                e.preventDefault()
                game.begin()
              }}
            >
              <label class="legend" for="r-quiz-name">Your name</label>
              <input
                id="r-quiz-name"
                class="rq-input"
                type="text"
                autocomplete="nickname"
                enterkeyhint="go"
                required
                maxlength={NAME_MAX}
                placeholder="So {m.displayName} knows who played"
                bind:value={game.name}
                {@attach focus}
              />
              <div class="rq-submit">
                <button type="submit" class="key key-primary key-lg" disabled={!game.nameValid}
                  >Start quiz</button
                >
                <span class="rq-hint meta" aria-hidden="true">or press Enter</span>
              </div>
            </form>
            <p class="meta">
              Your name and score go to {m.displayName}’s leaderboard. No account, no tracking.
            </p>
            {#if game.deepLink}
              <a href={game.deepLink} class="key key-quiet rq-app-link">
                <Smartphone class="size-4.5" aria-hidden="true" />Have Synara? Open in the app
              </a>
            {/if}
          </div>
        </div>
      </section>
    {:else if game.phase === 'question' && m && q}
      {#key game.index}
        <section
          class="faceplate rq-panel rq-body rq-split rq-question"
          aria-labelledby="r-quiz-h"
          {@attach enter(screen)}
        >
          <div class="rq-visual well">
            <Ring
              value={game.countdown}
              size={176}
              stroke={7}
              smooth={game.reducedMotion}
              tone={game.answered ? (game.picked === q.correct ? 'ok' : 'warn') : 'accent'}
              class="rq-q-ring"
            >
              <span class="lcd rq-ring-lcd" aria-hidden="true">
                <span class="lcd-dots">{pad(game.secondsLeft, 2)}</span><span class="lcd-dim"
                  >s</span
                >
              </span>
            </Ring>
          </div>
          <div class="rq-col">
            <div>
              <h1 id="r-quiz-h" class="h-title rq-title-xl" tabindex="-1" {@attach focus}>
                {q.prompt}
              </h1>
              <p class="meta mt-1">
                Faster answers score more.<span class="rq-fine"
                  >{` ${keyHint(q.options.length)}`}</span
                >
              </p>
            </div>
            <ul class="rq-options" class:grid2={q.options.length % 2 === 0}>
              {#each q.order as original, i (original)}
                {@const option = q.options[original]}
                {@const right = game.answered && original === q.correct}
                {@const wrong = game.answered && original === game.picked && original !== q.correct}
                {@const cover = game.url(option.cover)}
                <li {@attach enter({ transform: 'none', duration: 200, delay: 80 + i * 60 })}>
                  <button
                    class="key rq-option"
                    class:right
                    class:wrong
                    class:picked={game.picked === original}
                    data-quiz-option
                    aria-disabled={game.answered || !game.clipStarted}
                    aria-pressed={game.picked === original}
                    aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}
                    onclick={() => game.pick(original)}
                  >
                    <span
                      class="led"
                      class:ok={right}
                      class:miss={wrong}
                      class:flash={right}
                      class:blink={wrong}
                      aria-hidden="true"
                    ></span>
                    {#if i < 9}<span class="rq-num" aria-hidden="true">{i + 1}</span>{/if}
                    {#if cover}
                      <img src={cover} alt="" class="rq-cover" draggable="false" />
                    {:else}
                      <span class="rq-letter" class:keyed={i < 9} aria-hidden="true"
                        >{OPTION_LETTERS[i] ?? i + 1}</span
                      >
                    {/if}
                    <span class="rq-option-text">
                      <span class="rq-option-title">{option.title}</span>
                      {#if option.artist}<span class="rq-option-artist">{option.artist}</span>{/if}
                    </span>
                    {#if right}
                      <span class="readout rq-mark"
                        >{game.picked === original
                          ? `+${game.points[game.index]}`
                          : 'Answer'}{#if game.picked === original}<span
                            class="rq-float"
                            aria-hidden="true">+{game.points[game.index]}</span
                          >{/if}</span
                      >
                    {:else if wrong}
                      <span class="readout rq-mark">0</span>
                    {/if}
                  </button>
                </li>
              {/each}
            </ul>
            <p class="sr-only" aria-live="polite">{feedback}</p>
            <div class="rq-next">
              {#if game.answered}
                <button
                  class="key key-primary key-lg rq-cta"
                  onclick={() => game.next()}
                  {@attach enter({ y: 6, duration: 220, easing: '--ease-out-soft' })}
                  >{game.isLast ? 'See my score' : 'Next question'}</button
                >
              {/if}
            </div>
          </div>
        </section>
      {/key}
    {:else if game.phase === 'score' && m}
      <section
        class="faceplate rq-panel rq-body rq-split rq-result"
        aria-labelledby="r-quiz-h"
        {@attach enter(screen)}
      >
        <div class="rq-col rq-score-main">
          <p class="label text-accent-ink">Nice one, {game.name}</p>
          <div class="lcd rq-score">
            <h1 id="r-quiz-h" tabindex="-1" {@attach focus}>
              <span class="lcd-dots rq-score-num" aria-hidden="true"
                >{Math.round(shownScore.current)}</span
              >
              <span class="lcd-dim" aria-hidden="true">pts</span>
              <span class="sr-only">{game.finalScore} points</span>
            </h1>
            <p class="lcd-dim">{game.finalRight} of {game.questionCount} right</p>
          </div>
          <ol class="rq-segments rq-score-segments" aria-label="Your answers">
            {#each m.questions, i}
              {@const ok = game.wasRight(i)}
              <li
                data-state={ok ? 'right' : 'wrong'}
                {@attach enter({ transform: 'none', duration: 160, delay: 300 + i * 80 })}
              >
                <span class="sr-only">Question {i + 1}: {ok ? 'right' : 'wrong'}</span>
              </li>
            {/each}
          </ol>
        </div>
        <div class="rq-col">
          <div
            class="module rq-status"
            aria-live="polite"
            {@attach enter({ y: 12, duration: 320, delay: 1250, easing: '--ease-out-soft' })}
          >
            <div class="module-head">
              <span class="legend">Leaderboard</span>
              <span class="legend inline-flex items-center gap-2"
                ><span
                  class="led"
                  class:ok={game.submit === 'sent'}
                  class:on={game.submit === 'sending' || game.submit === 'idle'}
                  class:miss={game.submit === 'failed'}
                  aria-hidden="true"
                ></span>{game.submit === 'sent'
                  ? 'Sent'
                  : game.submit === 'failed'
                    ? 'Not sent'
                    : 'Sending'}</span
              >
            </div>
            <div class="module-body">
              {#if game.submit === 'sent'}
                <p class="h-sub">Sent to {m.displayName}</p>
                <p class="meta mt-1">Your score is on {m.displayName}’s leaderboard.</p>
              {:else if game.submit === 'failed' && game.submitError}
                {@const copy = ERROR_COPY[game.submitError]}
                <p class="h-sub">
                  {game.submitError === 'offline' ? 'Your score didn’t send' : copy.title}
                </p>
                <p class="meta mt-1">{copy.body}</p>
                {#if game.canRetrySubmit}
                  <button class="key key-sm mt-3" onclick={() => game.sendResult()}>
                    <RefreshCw class="size-4" aria-hidden="true" />Try again
                  </button>
                {/if}
              {:else}
                <p class="h-sub">Sending to {m.displayName}</p>
                <p class="meta mt-1">Adding your score to the leaderboard.</p>
              {/if}
            </div>
          </div>
          <div class="rq-cta rq-cta-group">
            <button class="key key-primary key-lg w-full" onclick={share}>
              <Share class="size-4.5" aria-hidden="true" />Share my score
            </button>
            <p class="meta" aria-live="polite">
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
      {@const primary = copy.retry || (copy.openInApp && game.deepLink)}
      <section class="module rq-panel rq-error" aria-labelledby="r-quiz-h">
        <div class="module-head">
          <span class="legend">Input</span>
          <span class="legend inline-flex items-center gap-2"
            ><span class="led" aria-hidden="true"></span>No signal</span
          >
        </div>
        <div class="module-body rq-body">
          <div class="rq-error-main">
            <div class="lcd rq-nosignal" aria-hidden="true">
              <span class="lcd-dots">NO SIGNAL</span>
            </div>
            <h1 id="r-quiz-h" class="h-title rq-title-xl" tabindex="-1" {@attach focus}>
              {copy.title}
            </h1>
            <p class="meta">{copy.body}</p>
          </div>
          <div class="rq-actions">
            {#if copy.retry}
              <button class="key key-primary key-lg" onclick={() => game.retry()}>Try again</button>
            {/if}
            {#if copy.openInApp && game.deepLink}
              <a href={game.deepLink} class="key key-primary key-lg">Open in Synara</a>
            {/if}
            <a href="/" class="key key-lg" class:key-quiet={primary}>Synara home</a>
          </div>
        </div>
      </section>
    {/if}
  </main>
</div>

<style>
  .rq {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    background: var(--color-bg);
  }
  .rq-top,
  .rq-stage {
    width: 100%;
    max-width: 32rem;
    margin-inline: auto;
    padding-inline: var(--gutter);
  }
  .rq-top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 1rem;
    row-gap: 0.875rem;
    padding-top: 1.25rem;
  }
  .brand {
    justify-self: start;
    display: inline-flex;
    color: var(--color-ink);
    border-radius: var(--radius-tight);
  }
  .rq-readout {
    display: flex;
    align-items: baseline;
    gap: 1.25rem;
    margin: 0;
    padding: 0.35rem 0.75rem;
    font-size: 1.125rem;
  }
  .rq-readout .lcd-dim {
    font-size: 0.6875rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .rq-segments {
    grid-column: 1 / -1;
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 5px;
  }
  .rq-segments li {
    height: 6px;
    border-radius: 2px;
    background: var(--color-led-off);
    box-shadow: inset 0 1px 1px rgb(0 0 0 / 0.4);
    transition:
      background-color var(--dur-ui),
      box-shadow var(--dur-ui);
  }
  .rq-segments li[data-state='now'] {
    background: var(--color-accent);
    box-shadow: 0 0 0.4rem color-mix(in oklab, var(--color-accent) 65%, transparent);
  }
  .rq-segments li[data-state='right'] {
    background: var(--color-ok);
    box-shadow: 0 0 0.4rem color-mix(in oklab, var(--color-ok) 55%, transparent);
  }
  .rq-segments li[data-state='wrong'] {
    background: var(--color-warn);
    box-shadow: 0 0 0.4rem color-mix(in oklab, var(--color-warn) 55%, transparent);
  }

  .rq-stage {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding-block: 1.25rem 1.5rem;
  }
  .rq-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    width: 100%;
  }
  .rq-panel > .module-body {
    flex: 1;
  }
  .rq-body {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  .faceplate.rq-body {
    padding: 1.25rem;
  }
  .rq-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    min-width: 0;
  }
  .rq-cta {
    width: 100%;
    margin-top: auto;
  }
  .rq-cta-group {
    display: grid;
    gap: 0.75rem;
  }
  h1:focus {
    outline: none;
  }
  .rq-fine {
    display: none;
  }
  @media (hover: hover) and (pointer: fine) {
    .rq-fine {
      display: inline;
    }
  }

  .rq-visual {
    display: flex;
    justify-content: center;
    padding: 1rem;
    --ring-track: color-mix(in oklab, var(--color-ink) 12%, transparent);
  }
  .rq-ring-lcd {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    width: 72%;
    height: 72%;
    border-radius: 50%;
    font-size: 2.25rem;
  }
  .rq-ring-lcd .lcd-dim {
    font-size: 0.875rem;
  }

  .rq-steps {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--color-line);
  }
  .rq-steps li {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding-block: 0.6rem;
    border-bottom: 1px solid var(--color-line);
  }
  .rq-step-label {
    flex: 1;
    color: var(--color-faint);
  }
  .rq-steps li:not([data-state='pending']) .rq-step-label {
    color: var(--color-ink);
  }
  .rq-steps li[data-state='active'] .rq-step-label {
    font-weight: 600;
  }
  .led.flash {
    animation: rq-led-flash 260ms var(--ease-out-soft) both;
  }
  .led.blink {
    animation: rq-led-blink 640ms steps(1, end) both;
  }
  .led.miss {
    background: radial-gradient(circle at 40% 35%, #fff0c8 0 18%, var(--color-warn) 55%);
    box-shadow:
      0 0 0.45rem color-mix(in oklab, var(--color-warn) 65%, transparent),
      0 0 0 1px rgb(0 0 0 / 0.2);
  }

  .rq-name-visual {
    padding: 0.75rem;
  }
  .rq-challenge {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 0.25rem;
    width: 100%;
    padding: 0.875rem 1rem;
    font-size: 0.75rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .rq-challenge-q {
    font-size: 3rem;
    line-height: 1;
  }

  .rq-form {
    display: grid;
    gap: 0.5rem;
    margin-top: auto;
  }
  .rq-input {
    min-height: 3rem;
    padding: 0 0.9rem;
    border-radius: var(--radius-key);
    border: 1px solid var(--color-line);
    background: var(--color-recess);
    box-shadow: var(--well);
    color: var(--color-ink);
    font: inherit;
    font-size: 1.0625rem;
  }
  .rq-input::placeholder {
    color: var(--color-faint);
  }
  .rq-input:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 1px;
  }
  .rq-submit {
    display: grid;
  }
  .rq-hint {
    display: none;
  }
  .rq-app-link {
    align-self: center;
  }

  .rq-options {
    list-style: none;
    margin: auto 0 0;
    padding: 0;
    display: grid;
    gap: 0.6rem;
  }
  .rq-option {
    position: relative;
    width: 100%;
    height: 100%;
    justify-content: flex-start;
    gap: 0.75rem;
    min-height: 3.5rem;
    padding: 0.5rem 0.9rem;
    text-transform: none;
    letter-spacing: 0;
    font-family: var(--font-sans);
    font-weight: 500;
    white-space: normal;
    text-align: left;
  }
  .rq-option[aria-disabled='true'] {
    opacity: 1;
    cursor: default;
  }
  .rq-option[aria-disabled='true']:active {
    transform: none;
  }
  .rq-option.picked {
    animation: rq-press 160ms var(--ease-out-soft);
  }
  .rq-option.right {
    border-color: var(--color-ok);
  }
  .rq-option.wrong {
    border-color: var(--color-warn);
  }
  .rq-num,
  .rq-letter,
  .rq-cover {
    flex: none;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: var(--radius-tight);
  }
  .rq-num {
    display: none;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border: 1px solid var(--color-line-strong);
    background: var(--color-recess);
    box-shadow: var(--well);
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--color-muted);
  }
  @media (hover: hover) and (pointer: fine) {
    .rq-num {
      display: grid;
    }
    .rq-letter.keyed {
      display: none;
    }
  }
  .rq-letter {
    display: grid;
    place-items: center;
    border: 1px solid var(--color-line-strong);
    font-family: var(--font-label);
    font-weight: 600;
    letter-spacing: 0.08em;
    color: var(--color-muted);
  }
  .rq-cover {
    object-fit: cover;
    box-shadow: var(--well);
  }
  .rq-option-text {
    flex: 1;
    min-width: 0;
    display: grid;
    line-height: 1.3;
  }
  .rq-option-title {
    font-weight: 600;
    overflow-wrap: break-word;
  }
  .rq-option-artist {
    font-size: 0.875rem;
    color: var(--color-muted);
    overflow-wrap: break-word;
  }
  .rq-mark {
    position: relative;
    flex: none;
  }
  .rq-float {
    position: absolute;
    right: 0;
    bottom: 100%;
    pointer-events: none;
    animation: rq-float 900ms var(--ease-out-soft) both;
  }
  .right .rq-mark {
    color: var(--color-ok);
  }
  .wrong .rq-mark {
    color: var(--color-warn);
  }
  .rq-next {
    min-height: 3.25rem;
    display: flex;
    flex-direction: column;
  }
  .rq-next .rq-cta {
    margin-top: 0;
  }

  .rq-score-main {
    flex: none;
  }
  .rq-score {
    padding: 1rem 1.1rem;
  }
  .rq-score h1 {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    font-weight: 400;
  }
  .rq-score-num {
    font-size: clamp(3.5rem, 2.5rem + 6vw, 4.75rem);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .rq-score .lcd-dim {
    font-size: 0.875rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .rq-score-segments li {
    height: 8px;
  }

  .rq-error-main {
    display: grid;
    gap: 0.75rem;
    margin-block: auto;
  }
  .rq-nosignal {
    justify-self: start;
    padding: 0.5rem 0.9rem;
    font-size: 1.25rem;
    letter-spacing: 0.08em;
  }
  .rq-actions {
    display: grid;
    gap: 0.6rem;
  }

  @media (min-width: 56.25rem) {
    .rq-top,
    .rq-stage {
      max-width: 72rem;
      padding-inline: 3rem;
    }
    .rq-top {
      padding-top: 2rem;
      row-gap: 1rem;
    }
    .rq-readout {
      font-size: 1.375rem;
      gap: 1.75rem;
      padding: 0.4rem 1rem;
    }
    .rq-readout .lcd-dim {
      font-size: 0.75rem;
    }
    .rq-segments li {
      height: 7px;
    }
    .rq-stage {
      justify-content: center;
      padding-block: 2rem 3rem;
    }
    .rq-panel {
      flex: none;
    }
    .module-body.rq-split,
    .faceplate.rq-split {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      column-gap: clamp(2.5rem, 5vw, 4.5rem);
      padding: 2rem 2.5rem;
    }
    .rq-col {
      flex: none;
    }
    .rq-visual {
      padding: 1.5rem;
    }
    .rq-split :global(.rq-load-ring) {
      --ring-size: 17.5rem;
    }
    .rq-split :global(.rq-q-ring) {
      --ring-size: 19rem;
    }
    .rq-ring-lcd {
      font-size: 3.5rem;
    }
    .rq-ring-lcd .lcd-dim {
      font-size: 1.125rem;
    }
    .rq-title-xl {
      font-size: clamp(1.75rem, 0.9rem + 1.7vw, 2.5rem);
      line-height: 1.08;
      letter-spacing: -0.018em;
    }
    .rq-cta {
      width: auto;
      min-width: 13.75rem;
      align-self: flex-start;
      margin-top: 0.25rem;
    }
    .rq-name-visual {
      align-self: stretch;
      width: 19rem;
      padding: 1.25rem;
    }
    .rq-challenge {
      height: 100%;
      gap: 0.75rem;
      font-size: 0.875rem;
    }
    .rq-challenge-q {
      font-size: 8rem;
    }
    .rq-form {
      margin-top: 0.25rem;
    }
    .rq-submit {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-top: 0.25rem;
    }
    .rq-submit .key {
      min-width: 11rem;
    }
    .rq-app-link {
      align-self: flex-start;
      margin-inline-start: -1.15rem;
    }
    .rq-question .rq-options {
      margin-top: 0.25rem;
    }
    .rq-options.grid2 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
    }
    .rq-option {
      min-height: 4.75rem;
    }
    .rq-next {
      min-height: 3.5rem;
    }
    .faceplate.rq-result {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
    .rq-score-main {
      gap: 1.5rem;
    }
    .rq-score {
      padding: 1.5rem 1.75rem;
    }
    .rq-score-num {
      font-size: 8.5rem;
    }
    .rq-score-segments li {
      height: 10px;
    }
    .rq-result .rq-cta {
      width: 100%;
    }
    .rq-error {
      width: min(100%, 44rem);
      margin-inline: auto;
    }
    .rq-error-main {
      margin-block: 0;
    }
    .rq-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-top: 0.75rem;
    }
  }
  @media (min-width: 56.25rem) and (hover: hover) and (pointer: fine) {
    .rq-submit .rq-hint {
      display: inline;
    }
  }

  @keyframes rq-led-flash {
    0% {
      transform: scale(1.6);
      filter: brightness(1.6);
    }
    100% {
      transform: scale(1);
      filter: none;
    }
  }
  @keyframes rq-led-blink {
    0%,
    50% {
      opacity: 1;
    }
    25%,
    75% {
      opacity: 0.25;
    }
  }
  @keyframes rq-press {
    50% {
      transform: translateY(2px);
    }
  }
  @keyframes rq-float {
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
