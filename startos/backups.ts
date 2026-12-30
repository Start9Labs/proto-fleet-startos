import { backup } from '@start9labs/start-sdk'
import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'
import { dbName, dbUser, pgdata, withPostgres } from './utils'

const dumpFile = `/backup-target/${dbName}-db.dump`
// Dumps are staged off the backup FUSE mount, which silently drops pg_dump's writes.
const tmpDump = `/tmp/${dbName}-db.dump`

export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes('main')
    .setOptions({ exclude: ['logs'] })
    .setPreBackup(async (effects) =>
      withPostgres(effects, 'pg-dump', async (sub) => {
        await backup.mountBackupTarget(await sub.rootfs)
        await sub.execFail(
          ['pg_dump', '-U', dbUser, '-Fc', '-f', tmpDump, dbName],
          {
            user: 'postgres',
            timeout: null,
          },
        )
        await sub.execFail(['cp', tmpDump, dumpFile], { timeout: null })
      }),
    )
    // TimescaleDB restores only between timescaledb_pre_restore() and
    // timescaledb_post_restore(), which the SDK's withPgDump cannot run.
    .setPostRestore(async (effects) => {
      const dbPassword = (await storeJson.read((s) => s.dbPassword).once())!
      await withPostgres(
        effects,
        'pg-restore',
        async (sub, psql) => {
          await backup.mountBackupTarget(await sub.rootfs)
          await sub.execFail(['createdb', '-U', dbUser, dbName], {
            user: 'postgres',
          })
          await psql('CREATE EXTENSION IF NOT EXISTS timescaledb')
          await psql('SELECT timescaledb_pre_restore()')
          await sub.execFail(['cp', dumpFile, tmpDump], { timeout: null })
          await sub.execFail(['chown', 'postgres:postgres', tmpDump])
          // Keep privileges: fleetd refuses a schema whose function ACLs differ.
          await sub.execFail(
            ['pg_restore', '-U', dbUser, '-d', dbName, '--no-owner', tmpDump],
            { user: 'postgres', timeout: null },
          )
          await psql('SELECT timescaledb_post_restore()')
        },
        async (sub) => {
          await sub.execFail(
            [
              'sh',
              '-c',
              `printf '%s' "$PW" > /tmp/pwfile && chown postgres /tmp/pwfile`,
            ],
            {
              env: { PW: dbPassword },
            },
          )
          await sub.execFail(
            [
              'initdb',
              '-D',
              pgdata,
              '-U',
              dbUser,
              '--pwfile=/tmp/pwfile',
              '--auth-host=scram-sha-256',
              '--auth-local=trust',
            ],
            { user: 'postgres', timeout: null },
          )
        },
      )
    }),
)
