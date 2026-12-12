import { REPO, REPO_BRANCH } from '$lib/docs/config'
import { fileForSlug, flatNav, nav } from '$lib/docs/load'
import { hero } from '$lib/components/home/content'
import type { RequestHandler } from './$types'

export const prerender = true

const SITE = 'https://synara.audio'

/** Real user pages, with the same descriptions the pages use for their meta tags. */
const pages: { title: string; path: string; description: string }[] = [
  {
    title: 'Home',
    path: '/',
    description: 'What Synara is, how the server and the apps fit together, and the main features.',
  },
  {
    title: 'Apps',
    path: '/apps/',
    description:
      'Screenshots of the Synara apps for Android, iPhone, iPad and desktop (Linux, Windows and macOS).',
  },
  {
    title: 'Download',
    path: '/download/',
    description:
      'Download Synara for Android, iPhone, iPad, Linux, Windows and macOS, add the Arch Linux repository, or pull the server image. Stable and dev channels.',
  },
  {
    title: 'Run a server',
    path: '/server/',
    description:
      'Self-host Synara with Docker Compose: requirements, a minimal SQLite setup, a full setup with Postgres and a Redis cluster, environment variables and first steps.',
  },
  {
    title: 'Docs',
    path: '/docs/',
    description: 'The synara-api documentation rendered on this site.',
  },
  {
    title: 'Privacy policy',
    path: '/privacy/',
    description: 'What data the Synara apps and this website process, and where it goes.',
  },
]

/** Raw markdown of a docs file in the synara-api repository. README is the repository root one. */
function rawUrl(file: string): string {
  const base = REPO.replace('https://github.com/', 'https://raw.githubusercontent.com/')
  return file === 'README.md'
    ? `${base}/${REPO_BRANCH}/README.md`
    : `${base}/${REPO_BRANCH}/docs/${file}`
}

export const GET: RequestHandler = () => {
  const docs = flatNav(nav()).map((item) => {
    const slug = item.href.replace(/^\/docs\//, '').replace(/\/$/, '')
    const file = fileForSlug(slug)
    if (!file) throw new Error(`No docs file for ${item.href}`)
    const description = item.description?.trim()
    return `- [${item.title}](${rawUrl(file)})${description ? `: ${description}` : ''}`
  })

  const lines = [
    '# Synara',
    '',
    `> ${hero.lead} ${hero.licence}`,
    '',
    '## Site',
    '',
    ...pages.map((p) => `- [${p.title}](${SITE}${p.path}): ${p.description}`),
    '',
    '## Docs',
    '',
    'Markdown sources of the synara-api documentation.',
    '',
    ...docs,
    '',
  ]
  return new Response(lines.join('\n'), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  })
}
