<script lang="ts">
  import Requirements from '$lib/components/server/Requirements.svelte'
  import SetupSteps from '$lib/components/server/SetupSteps.svelte'
  import ServerNotes from '$lib/components/server/ServerNotes.svelte'
  import EnvTable from '$lib/components/server/EnvTable.svelte'
  import DocLinks from '$lib/components/server/DocLinks.svelte'
  import SynaraProxy from '$lib/components/server/SynaraProxy.svelte'
  import OptionalServices from '$lib/components/server/OptionalServices.svelte'
  import UsersAdmins from '$lib/components/server/UsersAdmins.svelte'
  import Inline from '$lib/components/content/Inline.svelte'
  import ServerModern from '$lib/designs/modern/pages/ServerModern.svelte'
  import { backups, intro, servicesIntro, synaraProxy, users } from '$lib/components/server/content'
</script>

<svelte:head>
  <title>Run a server | Synara</title>
  <meta
    name="description"
    content="Self-host Synara with Docker Compose: requirements, SQLite, Postgres and full setups, the Synara proxy, optional services, backups, users and environment variables."
  />
</svelte:head>

<div class="design-retro">
  <section class="pt-10 pb-12 md:pt-16 md:pb-16" aria-labelledby="server-h">
    <div class="shell">
      <h1 id="server-h" class="h-display">{intro.title}</h1>
      <p class="lead mt-5">{intro.lead}</p>
    </div>
  </section>

  <div class="shell pb-16 md:pb-20">
    <Requirements />
  </div>

  <section class="section section-ruled" aria-labelledby="setup-h">
    <div class="shell">
      <h2 id="setup-h" class="h-section">Set it up</h2>
      <div class="mt-12"><SetupSteps /></div>
    </div>
  </section>

  <section class="section section-ruled" aria-labelledby="notes-h">
    <div class="shell grid grid-cols-1 gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
      <h2 id="notes-h" class="h-section self-start">Good to know</h2>
      <ServerNotes />
    </div>
  </section>

  <section class="section section-ruled" aria-labelledby="proxy-h">
    <div class="shell">
      <h2 id="proxy-h" class="h-section">{synaraProxy.title}</h2>
      <div class="mt-10"><SynaraProxy /></div>
    </div>
  </section>

  <section class="section section-ruled" aria-labelledby="services-h">
    <div class="shell">
      <h2 id="services-h" class="h-section">{servicesIntro.title}</h2>
      <p class="lead mt-4">{servicesIntro.lead}</p>
      <div class="mt-10"><OptionalServices /></div>
    </div>
  </section>

  <section class="section section-ruled" aria-labelledby="backups-h">
    <div class="shell grid grid-cols-1 gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
      <div class="self-start">
        <h2 id="backups-h" class="h-section">{backups.title}</h2>
        <p class="meta mt-4"><Inline text={backups.lead} /></p>
      </div>
      <ServerNotes items={backups.points} />
    </div>
  </section>

  <section class="section section-ruled" aria-labelledby="users-h">
    <div class="shell grid grid-cols-1 gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
      <div class="self-start">
        <h2 id="users-h" class="h-section">{users.title}</h2>
        <p class="meta mt-4"><Inline text={users.lead} /></p>
      </div>
      <div class="min-w-0"><UsersAdmins /></div>
    </div>
  </section>

  <section class="section section-ruled" aria-labelledby="env-h">
    <div class="shell">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="env-h" class="h-section">Key settings</h2>
          <p class="lead mt-4">{intro.envLead}</p>
        </div>
        <a class="link shrink-0 text-[0.9375rem]" href="/docs/environment_variables/"
          >All environment variables</a
        >
      </div>
      <div class="mt-10"><EnvTable /></div>
    </div>
  </section>

  <section class="section section-ruled" aria-labelledby="docs-h">
    <div class="shell">
      <h2 id="docs-h" class="h-title">Go further in the docs</h2>
      <div class="mt-6"><DocLinks /></div>
    </div>
  </section>
</div>

<div class="design-modern">
  <ServerModern />
</div>
