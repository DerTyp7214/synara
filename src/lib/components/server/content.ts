/*
 * /server/ copy as data. Facts were checked against synara-api (see docs/ENVIRONMENT_VARIABLES.md).
 * Strings may contain `backticks`, which render as inline code via content/Inline.svelte.
 */

export const intro = {
  title: 'Run your own server',
  lead: "Synara's server is open source under GPL-2.0 and ships as a Docker image. Start with one container and SQLite. Add Postgres, a Redis cluster and the trained recommendation model when you want them.",
  envLead: "The environment variables you're most likely to touch.",
}

export const requirements = [
  {
    title: 'Docker with Compose',
    body: 'Any machine you control: a home server, a spare PC or a rented VPS.',
  },
  {
    title: 'Storage for your library',
    body: 'Lossless files are large. Put the data volume on a disk with room to grow.',
  },
  {
    title: 'A reachable address',
    body: 'Port 8080 on your network. For listening on the go, an HTTPS reverse proxy such as Caddy or nginx in front of it, or a Synara proxy.',
  },
]

/** Compose files offered on /server/, in switch order. The first one is the default. */
export const composeVariants = {
  sqlite: {
    label: 'SQLite',
    body: 'One container. The database is a SQLite file in the data volume, which is fine for personal libraries.',
  },
  postgres: {
    label: 'Postgres',
    body: 'Synara plus a Postgres database. Recommended for larger libraries.',
  },
  full: {
    label: 'Full',
    body: 'Postgres, a Redis cluster, audio embeddings and the trained recommendation model. Needs an x86-64 machine: the embedding and recommendation images are amd64-only.',
  },
} as const

export const startCommands = 'docker compose up -d\ndocker compose logs -f synara'

export const firstSteps = [
  'Install the app from the download page and open it.',
  "Enter your server's address, for example `http://192.168.1.20:8080` or your HTTPS domain.",
  'Log in with the `CLIENT_ID` and `CLIENT_SECRET` from your compose file.',
]

/** "Good to know" notes. `href` adds a link after the body. */
export const notes: { title: string; body: string; href?: string; linkLabel?: string }[] = [
  {
    title: '/data is Synara’s own folder',
    body: '`/data` holds Synara’s data root (`/data/Synara/…`). Lossless files you already have can go into `/data/Synara/other`, which Synara indexes.',
  },
  {
    title: 'Owned by UID and GID 1000',
    body: 'The image runs as user 1000. If you swap the named volumes for bind mounts, make the folders writable for it: `sudo chown -R 1000:1000 ./data`.',
  },
  {
    title: 'SQLite or Postgres',
    body: 'SQLite needs no extra service, but search is simpler on it. Postgres is recommended for larger libraries and enables the full search index.',
  },
  {
    title: 'Postgres 19',
    body: 'The Postgres files use `postgres:19`, so a new install starts on 19. The volume mounts at `/var/lib/postgresql`, where Postgres keeps its data from 18 on. Already running on 18? Keep `image: postgres:18` until you have upgraded with the guide. Postgres 19 does not start on data from 18, and it leaves that data untouched.',
    href: '/docs/postgres_upgrade/',
    linkLabel: 'Upgrade Postgres',
  },
  {
    title: 'Redis has to be a cluster',
    body: 'Redis is optional. Leave `REDIS_HOST` empty to run without it. Synara connects to Redis in cluster mode only. Pointed at a plain standalone Redis, the server fails to start, so use `synara-redis-cluster` as in the full file.',
  },
  {
    title: 'Finding the server on your network',
    body: 'Apps look for servers on your network over Bonjour. That only reaches a server in Docker when its container uses `network_mode: host`. With the compose files on this page, enter the server’s address in the app instead.',
  },
  {
    title: 'Behind Caddy, nginx or another HTTPS proxy',
    body: 'If your own HTTPS reverse proxy in front of Synara doesn’t send `X-Forwarded-Proto`, set `SERVER_SSL_SUPPORTED: "true"` so apps know to use https/wss.',
  },
  {
    title: 'Plugins',
    body: 'Put the plugin’s `.jar` file into a folder, mount that folder at `/plugins` (for example `./plugins:/plugins`) and restart the server. The log then shows `Loaded plugin:` with its name.',
    href: '/docs/plugins/',
    linkLabel: 'Plugin guide',
  },
  {
    title: 'Upgrading from 0.0.1 or older',
    body: 'Run `ghcr.io/dertyp7214/synara:0.0.1-dev` until the log shows `Finished custom migration FillAlbumReleaseDates`, then update.',
  },
]

export type EnvVar = { name: string; body: string; def?: string }

/** Key settings, in groups. The full list lives in the docs. */
export const envGroups: { title: string; vars: EnvVar[] }[] = [
  {
    title: 'Basics',
    vars: [
      {
        name: 'CLIENT_ID, CLIENT_SECRET',
        body: 'Username and password of the initial admin. Created at startup if no user with that name exists. Changing them later does not change the password.',
      },
      {
        name: 'JWT_SECRET',
        body: 'Signs login tokens. Set a long random string.',
        def: 'changeme',
      },
      {
        name: 'DB_URL',
        body: 'JDBC URL. Use an absolute path for SQLite: `jdbc:sqlite:/data/synara.db`.',
      },
      { name: 'DB_DRIVER', body: '`org.postgresql.Driver` for Postgres.', def: 'org.sqlite.JDBC' },
      { name: 'DB_USER, DB_PASSWORD', body: 'Database credentials (Postgres).' },
      {
        name: 'CREDENTIALS_ENCRYPTION_KEY',
        body: 'Encrypts credentials stored in admin settings. Generate with `openssl rand -base64 32` and keep it with your backups. If unset, Synara generates a key and stores it in the config volume.',
      },
      {
        name: 'SERVER_SSL_SUPPORTED',
        body: 'Set to `true` if your own HTTPS reverse proxy, such as Caddy or nginx, doesn’t send `X-Forwarded-Proto`, so apps know to use https/wss.',
        def: 'false',
      },
      {
        name: 'REDIS_HOST, REDIS_PORT',
        body: 'Optional Redis. Leave `REDIS_HOST` empty to run without it. Cluster mode only: pointed at a plain standalone Redis, the server fails to start.',
      },
      { name: 'AUDIO_EMBED_URL', body: 'Audio embedding service. Empty disables it.' },
      {
        name: 'RECSYS_DATA_DIR',
        body: 'Directory shared with the recommendation service. Empty disables it.',
      },
      { name: 'PORT', body: 'Port the server listens on.', def: '8080' },
      {
        name: 'METRICS_ENABLED',
        body: 'Counts how often each server call is made, per user, for the admin statistics. Set to `false` to stop collecting.',
        def: 'true',
      },
    ],
  },
  {
    title: 'Storage and transcoding',
    vars: [
      {
        name: 'AUDIO_TRACKS_SECONDARY_PATH',
        body: 'A folder of music you already have, which Synara indexes next to its own.',
        def: '/data/Synara/other',
      },
      {
        name: 'AUDIO_LOSSLESS_FORMAT',
        body: 'Format of the lossless files the server writes itself, from uploads and imports: `FLAC`, `WAV` or `AIFF`.',
        def: 'FLAC',
      },
      {
        name: 'AUDIO_AUTO_TRANSCODE_QUALITIES',
        body: 'Opus bitrates in kbps to prepare every night, comma-separated, for example `96,160`. Without it, a copy is made the first time a song is requested at that bitrate and then kept.',
      },
      { name: 'AUDIO_AUTO_TRANSCODE_QUALITIES_AAC', body: 'The same for AAC.' },
      {
        name: 'AUDIO_TRANSCODE_PATH',
        body: 'Where transcoded copies are kept.',
        def: '/data/Synara/Transcode',
      },
      {
        name: 'DATA_IMAGES_PATH',
        body: 'Where covers and other images are kept.',
        def: '/data/Synara/Images',
      },
      {
        name: 'PODCASTS_LIBRARY_PATH',
        body: 'Your own podcast shows: one folder per show, and the audio files inside become episodes.',
        def: '/data/Synara/podcasts/library',
      },
      { name: 'BACKUP_DIR', body: 'Where backups are written.', def: '/backups' },
    ],
  },
]

/** The Synara proxy: self-hosted, the server dials out to it. Not an HTTPS reverse proxy. */
export const synaraProxy = {
  title: 'Reach it from anywhere',
  lead: 'The Synara proxy lets apps reach a server that has no open port. You run the proxy yourself on a machine with a public address, such as a small VPS. Your server connects out to it and keeps that connection open, so nothing has to be opened at home.',
  aside:
    'This is not the same as an HTTPS reverse proxy like Caddy or nginx. Those sit in front of a server that people can already reach.',
  proxyTitle: 'compose.yaml on the public machine',
  proxyCompose: `services:
  proxy:
    image: ghcr.io/dertyp7214/synara-proxy:latest-dev
    ports:
      - "8081:8081"
    environment:
      PORT: "8081"
      PROXY_KEY: change-me-proxy-key   # same key on your server
    restart: unless-stopped
`,
  serverTitle: 'Add to the synara service at home',
  serverEnv: `    environment:
      PROXY_HOSTNAME: proxy.example.com   # the proxy machine
      PROXY_CONTROL_PORT: "8081"
      PROXY_KEY: change-me-proxy-key
      PROXY_ID: my-server                 # part of your address
`,
  points: [
    {
      title: 'Your address',
      body: 'Your server answers at the proxy’s address followed by its `PROXY_ID`, for example `http://proxy.example.com:8081/my-server`. Every server on one proxy needs its own id. Without `PROXY_ID` the server gets a random one that changes with every restart, so set it for an address that stays the same.',
    },
    {
      title: 'The key',
      body: '`PROXY_KEY` has to match on the proxy and on your server. While the proxy has no key, it turns every server away.',
    },
    {
      title: 'HTTPS',
      body: 'The proxy speaks plain HTTP. For HTTPS, put Caddy or nginx in front of it and set `PROXY_SSL: "true"` and `PROXY_CONTROL_PORT: "443"` on your server. Turn off response buffering there, or live updates arrive late.',
    },
    {
      title: 'What stays direct',
      body: 'Login, your library, playback, downloads and friend quizzes work as on a direct connection. Another Synara server can also mirror yours through the proxy. The MCP endpoint, the Subsonic API and radio stream URLs don’t go through the proxy. Use the server’s own address for those. The same goes for the mirror page, which runs on the server you copy to.',
    },
  ],
}

export type Service = {
  title: string
  body: string
  env?: string[]
  href?: string
  linkLabel?: string
}

export const servicesIntro = {
  title: 'Optional services',
  lead: 'Extras to add when you want them, with the settings each one reads.',
}

/** Optional services and features a self-hoster can switch on. */
export const services: Service[] = [
  {
    title: 'Covers in Discord',
    body: 'Discord Rich Presence can only show a cover from a public link. Point the server at a public image cache with an upload token. When a cover isn’t there yet, the server uploads it and hands back its public link.',
    env: ['IMAGE_CACHE_URL', 'IMAGE_CACHE_TOKEN'],
  },
  {
    title: 'Credential server',
    body: 'Keeps the API keys and importer logins of your setup encrypted on a separate small server. Each Synara server only gets what an admin granted it. Tidal and Spotify secrets stay there, and servers receive short-lived tokens instead. Personal logins, such as your own Tidal session or ListenBrainz token, stay on the Synara server. Admins connect it on the Credentials settings page or with these variables.',
    env: [
      'CREDENTIAL_SERVER_URL',
      'CREDENTIAL_SERVER_CLIENT_ID',
      'CREDENTIAL_SERVER_CLIENT_SECRET',
    ],
    href: '/docs/credential_server/',
    linkLabel: 'Set up the credential server',
  },
  {
    title: 'Listen backup',
    body: 'A small receiver that keeps a copy of your listening history in its own database, so a lost main database doesn’t take your stats with it. Run it with a `BACKUP_KEY`, then an admin enters its address and key on the server. New listens are sent every hour. Listens imported from ListenBrainz are left out, since you can import them again.',
    href: '/docs/listen_backup/',
    linkLabel: 'Run a listen backup',
  },
  {
    title: 'AI assistants (MCP)',
    body: 'Lets an AI assistant read your listening history and stats. It can’t change anything. Create an API key with the MCP scope in the API key settings of an app, then add `https://your-server/mcp` as a remote MCP server with the header `Authorization: Bearer <key>`.',
    href: '/docs/mcp/',
    linkLabel: 'MCP setup',
  },
  {
    title: 'Radio for any player',
    body: 'Any player that opens a stream URL can play an endless radio mix from your server, as AAC with song titles. It starts from a random mix, a song, an album, an artist, a playlist or a channel an admin put together. Create an API key with the radio scope and add it to the URL: `https://your-server/radio/stream?quality=192&apiKey=<key>`. API keys don’t expire, and you can revoke them.',
    href: '/docs/streaming_and_playback/',
    linkLabel: 'Radio routes',
  },
  {
    title: 'Podcasts',
    body: 'Subscribed feeds are checked every hour. For each show, the server either streams episodes from the feed or imports them, so they are stored on your server. Your own shows go into the podcast folder, one folder per show. Searching podcast directories needs a Podcast Index key and secret, set with these variables or in the admin settings.',
    env: ['PODCASTS_LIBRARY_PATH', 'PODCAST_INDEX_API_KEY', 'PODCAST_INDEX_API_SECRET'],
  },
  {
    title: 'Links to other streaming services',
    body: 'The server looks up where your songs, albums and new releases are on other streaming services through a link resolver. It needs an API key. Without one, the server skips these lookups. You can also run your own link resolver and point `LINKRESOLVER_URL` at it.',
    env: ['LINKRESOLVER_API_KEY', 'LINKRESOLVER_URL'],
    href: '/docs/server_administration/',
    linkLabel: 'Link resolver setup',
  },
]

export const backups = {
  title: 'Backups and restore',
  lead: 'Every night the server writes a backup to the `/backups` volume and keeps the newest ten.',
  points: [
    {
      title: 'What’s in it',
      body: 'The database and all covers. Your music files are not, so back up the data volume yourself. Covers are stored once, in a `blobs` folder next to the backup files, so always copy the whole folder.',
    },
    {
      title: 'Admins decide when',
      body: 'Admins can change the schedule, start a backup at any time, restore one or delete old ones.',
    },
    {
      title: 'Start a new server from a backup',
      body: 'Put the backup folder on the `/backups` volume and set `SETUP_FROM_BACKUP` to the file, for example `/backups/backup-2026-01-31_02-00-00.zip`. The server only uses it while its database is still empty. It restores the backup and then restarts.',
    },
    {
      title: 'Keep the encryption key',
      body: 'Keep `CREDENTIALS_ENCRYPTION_KEY`, or the config volume, with your backups. Without it, keys stored in the admin settings can’t be read on another machine.',
    },
    {
      title: 'Versions',
      body: 'A backup from a newer server version is refused, so update the server first. A refused restore changes nothing.',
    },
  ],
}

export const users = {
  title: 'Users and admins',
  lead: 'One server can host several people. Each account has its own likes, playlists, listening history and settings. The first admin comes from `CLIENT_ID`. Admins create the other accounts and decide what each one may do.',
  rights: [
    { name: 'Import', body: 'Add music through the importers and sync favourites.' },
    {
      name: 'Edit',
      body: 'Fix song, album and artist details, merge or split artists, add aliases, set lyrics and upload audio.',
    },
    { name: 'Delete', body: 'Remove songs, albums and server-wide playlists.' },
    {
      name: 'Podcasts',
      body: 'Choose whether a show’s episodes are stored on the server, store or remove single episodes and rescan the podcast folder.',
    },
    {
      name: 'Admin',
      body: 'Everything above, plus accounts, backups, scheduled tasks and their logs, radio channels, server settings and credentials.',
    },
  ],
  foot: 'Admins also see how often each server call is made, per user. Set `METRICS_ENABLED` to `false` to stop collecting that.',
}

export const docLinks = [
  {
    href: '/docs/environment_variables/',
    title: 'Environment variables',
    body: 'Every setting, with defaults: importers, proxies, storage paths, metrics.',
  },
  {
    href: '/docs/mcp/',
    title: 'MCP',
    body: 'Connect an AI assistant to your listening history, read-only.',
  },
  {
    href: '/docs/plugins/',
    title: 'Plugins',
    body: 'Add importers, indexers, routes, tasks and screens.',
  },
  {
    href: '/docs/client_getting_started/',
    title: 'Build a client',
    body: 'REST, Kotlin RPC, Subsonic and MCP: pick an API and make your first call.',
  },
]
