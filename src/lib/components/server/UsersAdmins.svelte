<script lang="ts">
  import Inline from '$lib/components/content/Inline.svelte'
  import { users } from './content'
</script>

<!-- Rights as the labelled rows of a module, like a patch bay legend. -->
<section class="module" aria-labelledby="rights-h">
  <div class="module-head">
    <h3 id="rights-h" class="module-title">Rights</h3>
    <span class="led ok" aria-hidden="true"></span>
  </div>
  <dl class="rights">
    {#each users.rights as r (r.name)}
      <div class="right">
        <dt class="readout text-ink">{r.name}</dt>
        <dd class="meta">{r.body}</dd>
      </div>
    {/each}
  </dl>
</section>
<p class="meta mt-4"><Inline text={users.foot} /></p>

<style>
  .rights {
    display: grid;
  }
  .right {
    display: grid;
    gap: 0.25rem;
    padding: 1rem 1.25rem;
  }
  .right + .right {
    border-top: 1px solid var(--color-line);
  }
  .right dt {
    font-weight: 600;
  }
  @media (min-width: 48rem) {
    .right {
      grid-template-columns: 8rem minmax(0, 1fr);
      gap: 1.5rem;
      padding: 1rem 1.75rem;
    }
  }
</style>
