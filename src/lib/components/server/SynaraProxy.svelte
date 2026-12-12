<script lang="ts">
  import CodeBlock from '$lib/components/CodeBlock.svelte'
  import ServerNotes from './ServerNotes.svelte'
  import { synaraProxy as p } from './content'
</script>

<!-- The self-hosted Synara proxy: copy on the left, the two snippets on the right, notes below. -->
<div class="grid grid-cols-1 gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
  <div>
    <p class="meta">{p.lead}</p>
    <p class="aside meta mt-4">{p.aside}</p>
  </div>
  <div class="min-w-0 space-y-4">
    <CodeBlock title={p.proxyTitle} code={p.proxyCompose} />
    <CodeBlock title={p.serverTitle} code={p.serverEnv} />
  </div>
</div>
<div class="mt-12"><ServerNotes items={p.points} /></div>

<style>
  .aside {
    padding: 0.75rem 1rem;
    border-radius: var(--radius-key);
    background: var(--color-recess);
    box-shadow: var(--well);
  }
</style>
