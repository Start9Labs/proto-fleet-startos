import { SubContainer, utils } from '@start9labs/start-sdk'
import { access } from 'node:fs/promises'
import { manifest } from './manifest'
import { sdk } from './sdk'

export const uiPort = 80
export const apiPort = 4000
export const pgPort = 5432
export const pgHost = '127.0.0.1'
export const dbName = 'fleet'
export const dbUser = 'fleet'
export const adminUsername = 'admin'

const pgMount = '/home/postgres/pgdata'
const pgDataSubpath = 'data'
export const pgdata = `${pgMount}/${pgDataSubpath}`

const pgSettings = [
  `listen_addresses=${pgHost}`,
  'shared_preload_libraries=timescaledb,pg_stat_statements',
]

export const profiles = ['mini', 'standard', 'max'] as const
export type Profile = (typeof profiles)[number]

// Upstream's defaults for every key a profile in
// proto-fleet/deployment-files/profiles/ can override, from its compose files.
export const profileDefaults: Record<string, string> = {
  PG_MAX_CONNECTIONS: '300',
  PG_SHARED_BUFFERS: '256MB',
  PG_EFFECTIVE_CACHE_SIZE: '768MB',
  PG_MAINTENANCE_WORK_MEM: '64MB',
  PG_CHECKPOINT_TIMEOUT: '5min',
  PG_WAL_BUFFERS: '16MB',
  PG_WAL_COMPRESSION: 'off',
  PG_RANDOM_PAGE_COST: '1.1',
  PG_EFFECTIVE_IO_CONCURRENCY: '200',
  PG_WORK_MEM: '32MB',
  PG_TEMP_FILE_LIMIT: '-1',
  PG_MIN_WAL_SIZE: '1GB',
  PG_MAX_WAL_SIZE: '4GB',
  PG_MAX_WORKER_PROCESSES: '19',
  PG_MAX_PARALLEL_WORKERS_PER_GATHER: '4',
  PG_MAX_PARALLEL_WORKERS: '8',
  PG_MAX_PARALLEL_MAINTENANCE_WORKERS: '4',
  PG_TS_MAX_BACKGROUND_WORKERS: '8',
  PG_TRACK_IO_TIMING: 'on',
  PG_LOG_MIN_DURATION_STATEMENT: '5000',
  DB_MAX_OPEN_CONNS: '250',
  DB_MAX_IDLE_CONNS: '50',
  TELEMETRY_FETCH_INTERVAL: '5s',
  TELEMETRY_STALENESS_THRESHOLD: '20s',
  TELEMETRY_CONCURRENCY_LIMIT: '1500',
  TELEMETRY_METRIC_TIMEOUT: '8s',
  TIMESCALEDB_QUERY_TIMEOUT: '60s',
  TIMESCALEDB_MAX_TIME_SERIES_ROWS: '100000',
  TIMESCALEDB_ASYNC_METRIC_COMMIT: 'false',
  FLEET_COMMAND_MAX_WORKERS: '500',
}

export function parseEnvFile(text: string): Record<string, string> {
  return Object.fromEntries(
    text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
  )
}

// The postgres command-line flags upstream's docker-compose.base.yaml passes.
export function postgresArgs(p: Record<string, string>): string[] {
  return [
    ...pgSettings,
    `max_connections=${p.PG_MAX_CONNECTIONS}`,
    `shared_buffers=${p.PG_SHARED_BUFFERS}`,
    `effective_cache_size=${p.PG_EFFECTIVE_CACHE_SIZE}`,
    `maintenance_work_mem=${p.PG_MAINTENANCE_WORK_MEM}`,
    'checkpoint_completion_target=0.9',
    `checkpoint_timeout=${p.PG_CHECKPOINT_TIMEOUT}`,
    `wal_buffers=${p.PG_WAL_BUFFERS}`,
    `wal_compression=${p.PG_WAL_COMPRESSION}`,
    'default_statistics_target=100',
    `random_page_cost=${p.PG_RANDOM_PAGE_COST}`,
    `effective_io_concurrency=${p.PG_EFFECTIVE_IO_CONCURRENCY}`,
    `work_mem=${p.PG_WORK_MEM}`,
    `temp_file_limit=${p.PG_TEMP_FILE_LIMIT}`,
    `min_wal_size=${p.PG_MIN_WAL_SIZE}`,
    `max_wal_size=${p.PG_MAX_WAL_SIZE}`,
    `max_worker_processes=${p.PG_MAX_WORKER_PROCESSES}`,
    `max_parallel_workers_per_gather=${p.PG_MAX_PARALLEL_WORKERS_PER_GATHER}`,
    `max_parallel_workers=${p.PG_MAX_PARALLEL_WORKERS}`,
    `max_parallel_maintenance_workers=${p.PG_MAX_PARALLEL_MAINTENANCE_WORKERS}`,
    `timescaledb.max_background_workers=${p.PG_TS_MAX_BACKGROUND_WORKERS}`,
    'pg_stat_statements.track_utility=off',
    `track_io_timing=${p.PG_TRACK_IO_TIMING}`,
    `log_min_duration_statement=${p.PG_LOG_MIN_DURATION_STATEMENT}`,
    'log_parameter_max_length=0',
    'log_parameter_max_length_on_error=0',
  ].flatMap((a) => ['-c', a])
}

export const fleetdDbEnv = (dbPassword: string) => ({
  DB_ADDRESS: `${pgHost}:${pgPort}`,
  DB_NAME: dbName,
  DB_USERNAME: dbUser,
  DB_PASSWORD: dbPassword,
  DB_SSL_MODE: 'disable',
})

// Must run before fleetd touches a database an older image created.
export const updateExtensionsCommand: [string, ...string[]] = [
  'sh',
  '-ec',
  `for ext in timescaledb timescaledb_toolkit; do
  installed=$(psql -XtA -v ON_ERROR_STOP=1 -U ${dbUser} -d ${dbName} -c "SELECT 1 FROM pg_extension WHERE extname='$ext'")
  if [ "$installed" = 1 ]; then
    psql -X -v ON_ERROR_STOP=1 -U ${dbUser} -d ${dbName} -c "ALTER EXTENSION $ext UPDATE"
  fi
done`,
]

// PostgreSQL must not hold pg_ctl's output streams open.
const pgLog = '/tmp/postgres.log'

export const dbMounts = () =>
  sdk.Mounts.of().mountVolume({
    volume: sdk.volumes.db,
    subpath: null,
    mountpoint: pgMount,
    readonly: false,
  })

export async function hasPostgresData() {
  try {
    await access(sdk.volumes.db.subpath(`${pgDataSubpath}/PG_VERSION`))
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw error
  }
}

// Runs `fn` against a temporary PostgreSQL, reachable by other subcontainers on
// 127.0.0.1. The timescaledb daemon must be stopped.
export async function withPostgres(
  effects: Parameters<typeof SubContainer.withTemp>[0],
  name: string,
  fn: (
    sub: SubContainer<typeof manifest>,
    psql: (sql: string) => Promise<{ stdout: string | Buffer }>,
  ) => Promise<void>,
  init?: (sub: SubContainer<typeof manifest>) => Promise<void>,
) {
  await sdk.SubContainer.withTemp(
    effects,
    { imageId: 'timescaledb' },
    dbMounts(),
    name,
    async (sub) => {
      await sub.execFail(['mkdir', '-p', '/var/run/postgresql'])
      await sub.execFail(
        ['chown', '-R', 'postgres:postgres', pgMount, '/var/run/postgresql'],
        {
          timeout: null,
        },
      )
      await init?.(sub)
      await sub.exec(['rm', '-f', `${pgdata}/postmaster.pid`], {
        user: 'postgres',
      })
      try {
        await sub.execFail(
          [
            'pg_ctl',
            'start',
            '-w',
            '-t',
            '120',
            '-D',
            pgdata,
            '-l',
            pgLog,
            '-o',
            pgSettings.map((setting) => `-c ${setting}`).join(' '),
          ],
          { user: 'postgres', timeout: null },
        )
      } catch (e) {
        const error = utils.asError(e)
        const tail = await sub
          .execFail(['tail', '-n', '20', pgLog], { user: 'postgres' })
          .then(
            ({ stdout }) => String(stdout).trim(),
            () => '',
          )
        if (tail) error.message += `\n${tail}`
        throw error
      }
      await fn(sub, (sql) =>
        sub.execFail(
          [
            'psql',
            '-XtA',
            '-v',
            'ON_ERROR_STOP=1',
            '-U',
            dbUser,
            '-d',
            dbName,
            '-c',
            sql,
          ],
          {
            user: 'postgres',
            timeout: null,
          },
        ),
      )
      await sub.execFail(['pg_ctl', 'stop', '-w', '-t', '120', '-D', pgdata], {
        user: 'postgres',
        timeout: null,
      })
    },
  )
}
