<script lang="ts">
  import Inline from '$lib/components/content/Inline.svelte'
  import { services } from './content'
</script>

<!-- One module per optional service: what it does, the settings it reads, and its guide. -->
<ul class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
  {#each services as s (s.title)}
    <li class="module flex flex-col">
      <div class="module-head">
        <h3 class="h-sub">{s.title}</h3>
        <span class="led" aria-hidden="true"></span>
      </div>
      <div class="flex grow flex-col gap-4 p-5">
        <p class="meta"><Inline text={s.body} /></p>
        {#if s.env}
          <div class="mt-auto">
            <span class="legend">Settings</span>
            <ul class="meta mt-1.5 flex flex-wrap gap-1.5">
              {#each s.env as e (e)}<li><code class="code-inline">{e}</code></li>{/each}
            </ul>
          </div>
        {/if}
        {#if s.href}
          <a class="link w-fit text-[0.9375rem] {s.env ? '' : 'mt-auto'}" href={s.href}
            >{s.linkLabel}</a
          >
        {/if}
      </div>
    </li>
  {/each}
</ul>
