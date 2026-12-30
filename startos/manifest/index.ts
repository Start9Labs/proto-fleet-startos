import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'proto-fleet',
  title: 'Proto Fleet',
  license: 'Apache-2.0',
  packageRepo: 'https://github.com/Start9Labs/proto-fleet-startos',
  upstreamRepo: 'https://github.com/block/proto-fleet',
  marketingUrl: 'https://proto.xyz',
  donationUrl: null,
  description: { short, long },
  volumes: ['main', 'db'],
  images: {
    fleet: {
      source: { dockerBuild: {} },
      arch: ['x86_64', 'aarch64'],
    },
    timescaledb: {
      source: {
        dockerBuild: {
          workdir: 'proto-fleet/server/timescaledb',
          // Never lower the TimescaleDB or toolkit version: a database cannot
          // open on an image older than the one that last ran it.
          buildArgs: {
            PG_VERSION: '18.7-1.pgdg24.04+5',
            PGVECTOR_VERSION: '1.0.0-1.pgdg24.04+1',
            TIMESCALEDB_VERSION: '2.32.3~ubuntu24.04-1807',
            TOOLKIT_VERSION: '1:1.30.0~ubuntu24.04',
          },
        },
      },
      arch: ['x86_64', 'aarch64'],
    },
  },
})
