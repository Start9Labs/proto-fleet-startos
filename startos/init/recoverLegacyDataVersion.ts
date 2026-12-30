import { sdk } from '../sdk'
import { hasPostgresData, withPostgres } from '../utils'

// A soft uninstall clears the data version but retains PostgreSQL data.
export const recoverLegacyDataVersion = sdk.setupOnInit(async (effects) => {
  if ((await effects.getDataVersion()) || !(await hasPostgresData())) return

  await withPostgres(effects, 'identify-db', async (_, psql) => {
    const { stdout } = await psql(`
      SELECT to_regclass('public.pool') IS NOT NULL
         AND to_regclass('public.pool_configuration') IS NULL
    `)
    if (stdout.toString().trim() === 't') {
      await effects.setDataVersion({ version: '<0.7.0:0' })
    }
  })
})
