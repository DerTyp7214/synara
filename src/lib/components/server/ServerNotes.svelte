<script lang="ts">
  import Inline from '$lib/components/content/Inline.svelte'
  import { notes } from './content'

  type Note = { title: string; body: string; href?: string; linkLabel?: string }
  let { items = notes }: { items?: Note[] } = $props()
</script>

<dl class="grid gap-x-10 gap-y-8 md:grid-cols-2">
  {#each items as n (n.title)}
    <div class="note">
      <dt class="h-sub">{n.title}</dt>
      <dd class="meta mt-1.5">
        <Inline text={n.body} />
        {#if n.href}<a class="link mt-2 block w-fit" href={n.href}>{n.linkLabel}</a>{/if}
      </dd>
    </div>
  {/each}
</dl>

<style>
  .note {
    padding-left: 1rem;
    border-left: 2px solid var(--color-line-strong);
  }
</style>
