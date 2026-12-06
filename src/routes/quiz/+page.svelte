<script lang="ts">
  import { onMount } from 'svelte'
  import QuizModern from '$lib/designs/modern/pages/QuizModern.svelte'
  import QuizRetro from '$lib/designs/retro/pages/QuizRetro.svelte'
  import { design } from '$lib/designs/design.svelte'
  import { QuizGame } from '$lib/quiz/state.svelte'
  import { quizKeys } from '$lib/quiz/keys'

  const game = new QuizGame()

  let pageTitle = $derived(
    game.manifest ? `${game.manifest.displayName}’s quiz | Synara` : 'Friend quiz | Synara'
  )

  $effect(() => {
    if (game.phase !== 'question') return
    const onKey = quizKeys(game)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  onMount(() => {
    game.load(location.hash, location.protocol)
    const onHash = () => {
      if (game.phase === 'loading' || game.phase === 'ready' || game.phase === 'error') game.retry()
    }
    addEventListener('hashchange', onHash)
    return () => {
      removeEventListener('hashchange', onHash)
      game.destroy()
    }
  })
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta name="robots" content="noindex" />
  <meta name="referrer" content="no-referrer" />
</svelte:head>

{#if design.isModern}
  <QuizModern {game} />
{:else}
  <QuizRetro {game} />
{/if}
