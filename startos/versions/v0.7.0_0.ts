import { IMPOSSIBLE, SubContainer, VersionInfo, z } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import type { manifest } from '../manifest'
import { sdk } from '../sdk'
import {
  fleetdDbEnv,
  hasPostgresData,
  updateExtensionsCommand,
  withPostgres,
} from '../utils'

const poolImportReport = z.object({
  Unresolved: z
    .array(
      z.object({
        Source: z.object({ Kind: z.string(), ID: z.string() }),
        Reason: z.string(),
      }),
    )
    .nullable(),
})

async function importPools(
  fleet: SubContainer<typeof manifest>,
  env: Record<string, string>,
  organizationId: bigint,
  psql: (sql: string) => Promise<{ stdout: string | Buffer }>,
) {
  const result = await fleet.exec(
    [
      '/app/fleet-db-transition',
      'import-pool-configurations',
      `--organization-id=${organizationId}`,
    ],
    { env, timeout: null },
  )
  const output = result.stdout.toString().trim()
  if (result.exitCode !== 1 || !output) result.throw()

  const { Unresolved } = poolImportReport.parse(JSON.parse(output))
  const unresolved = Unresolved ?? []
  if (unresolved.length === 0) result.throw()

  // Only device readback is optional during pool import.
  const blocked = unresolved.filter(
    ({ Source }) => Source.Kind !== 'device_readback',
  )
  if (blocked.length > 0) {
    const { stdout } = await psql(`
      SELECT COALESCE(jsonb_object_agg(id, pool_name), '{}')
      FROM pool WHERE org_id = ${organizationId}
    `)
    const names = z
      .record(z.string(), z.string())
      .parse(JSON.parse(stdout.toString()))
    const details = blocked
      .map(({ Source: { Kind, ID }, Reason }) => {
        if (Kind !== 'operator_pool') return `${Kind} ${ID}: ${Reason}`
        const name = names[ID] ? ` ${JSON.stringify(names[ID])}` : ''
        return `Saved pool${name} (ID ${ID}): ${Reason}`
      })
      .join('\n')
    throw new Error(
      `Some saved pools cannot be moved to Proto Fleet 0.7.0. Correct or delete them in Proto Fleet, then update again.\n${details}`,
    )
  }
  console.info(`Pool import report: ${output}`)
}

export const v_0_7_0_0 = VersionInfo.of({
  version: '0.7.0:0',
  releaseNotes: {
    en_US: `Updated Proto Fleet to 0.7.0. Back up Proto Fleet before you update: the database is converted and cannot be downgraded. The update takes longer with a large history.

- Saved mining pools move to the new pool configurations. Your miners keep mining to their current pools; assign them a configuration in Proto Fleet to manage those pools from there.
- New: filter and sort miners by pool configuration
- New: schedules link to the results of the commands they ran
- Fix: pools can be configured when Proto Fleet is opened over plain HTTP
- Fix: slow miners get more time to answer before a reading is missed
- Security: miner connections reject redirects, and credentials are kept out of the server logs

[Full release notes](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
    es_ES: `Proto Fleet actualizado a 0.7.0. Haga una copia de seguridad de Proto Fleet antes de actualizar: la base de datos se convierte y no se puede volver a una versión anterior. La actualización tarda más con un historial grande.

- Los pools de minería guardados pasan a las nuevas configuraciones de pool. Sus mineros siguen minando en sus pools actuales; asígneles una configuración en Proto Fleet para gestionar esos pools desde allí.
- Novedad: filtrar y ordenar los mineros por configuración de pool
- Novedad: las programaciones enlazan con los resultados de los comandos que ejecutaron
- Corrección: se pueden configurar pools cuando Proto Fleet se abre por HTTP sin cifrar
- Corrección: los mineros lentos disponen de más tiempo para responder antes de perder una lectura
- Seguridad: las conexiones con los mineros rechazan redirecciones y las credenciales no aparecen en los registros del servidor

[Notas de la versión completas](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
    de_DE: `Proto Fleet auf 0.7.0 aktualisiert. Sichern Sie Proto Fleet vor dem Update: Die Datenbank wird umgewandelt und lässt sich nicht zurückstufen. Mit großem Verlauf dauert das Update länger.

- Gespeicherte Mining-Pools werden in die neuen Pool-Konfigurationen übernommen. Ihre Miner schürfen weiter auf ihren aktuellen Pools; weisen Sie ihnen in Proto Fleet eine Konfiguration zu, um diese Pools dort zu verwalten.
- Neu: Miner nach Pool-Konfiguration filtern und sortieren
- Neu: Zeitpläne verlinken auf die Ergebnisse der ausgeführten Befehle
- Behoben: Pools lassen sich konfigurieren, wenn Proto Fleet über einfaches HTTP geöffnet wird
- Behoben: Langsame Miner haben mehr Zeit zu antworten, bevor ein Messwert ausfällt
- Sicherheit: Verbindungen zu Minern lehnen Weiterleitungen ab, und Zugangsdaten erscheinen nicht mehr in den Serverprotokollen

[Vollständige Versionshinweise](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
    pl_PL: `Zaktualizowano Proto Fleet do 0.7.0. Przed aktualizacją wykonaj kopię zapasową Proto Fleet: baza danych jest konwertowana i nie można wrócić do starszej wersji. Aktualizacja trwa dłużej przy dużej historii.

- Zapisane pule wydobywcze są przenoszone do nowych konfiguracji pul. Koparki nadal kopią w swoich obecnych pulach; przypisz im konfigurację w Proto Fleet, aby zarządzać tymi pulami z tego miejsca.
- Nowość: filtrowanie i sortowanie koparek według konfiguracji puli
- Nowość: harmonogramy prowadzą do wyników wykonanych poleceń
- Poprawka: pule można konfigurować, gdy Proto Fleet jest otwarte przez zwykłe HTTP
- Poprawka: wolne koparki mają więcej czasu na odpowiedź, zanim odczyt zostanie pominięty
- Bezpieczeństwo: połączenia z koparkami odrzucają przekierowania, a dane logowania nie trafiają do dzienników serwera

[Pełne informacje o wydaniu](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
    fr_FR: `Proto Fleet mis à jour vers 0.7.0. Sauvegardez Proto Fleet avant la mise à jour : la base de données est convertie et ne peut pas revenir à une version antérieure. La mise à jour est plus longue avec un historique volumineux.

- Les pools de minage enregistrés passent dans les nouvelles configurations de pool. Vos mineurs continuent de miner sur leurs pools actuels ; attribuez-leur une configuration dans Proto Fleet pour gérer ces pools depuis celui-ci.
- Nouveau : filtrer et trier les mineurs par configuration de pool
- Nouveau : les planifications renvoient aux résultats des commandes exécutées
- Correction : les pools peuvent être configurés lorsque Proto Fleet est ouvert en HTTP simple
- Correction : les mineurs lents disposent de plus de temps pour répondre avant qu’une mesure soit manquée
- Sécurité : les connexions aux mineurs refusent les redirections et les identifiants n’apparaissent plus dans les journaux du serveur

[Notes de version complètes](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
  },
  migrations: {
    // 0.7.0 no longer reads the pools 0.6 saved. Upstream's importer copies them
    // to the new pool configurations, and must run before fleetd first starts.
    up: async ({ effects }) => {
      if (!(await hasPostgresData())) return

      const { dbPassword, encryptMasterKey } = (await storeJson.read().once())!
      const env = {
        ...fleetdDbEnv(dbPassword),
        DB_MAX_OPEN_CONNS: '20',
        DB_MAX_IDLE_CONNS: '5',
        SERVICE_MASTER_KEY: encryptMasterKey,
        PLUGINS_DIR: '/app/plugins',
      }
      await withPostgres(effects, 'migrate-db', async (db, psql) => {
        await db.execFail(updateExtensionsCommand, {
          user: 'postgres',
          timeout: null,
        })
        await sdk.SubContainer.withTemp(
          effects,
          { imageId: 'fleet' },
          null,
          'import-pools',
          async (fleet) => {
            await fleet.execFail(['/app/fleet-db-transition', 'migrate'], {
              env,
              timeout: null,
            })
            const { stdout } = await psql('SELECT id FROM organization')
            for (const id of stdout.toString().split('\n').filter(Boolean)) {
              await importPools(fleet, env, BigInt(id), psql)
            }
          },
        )
      })
    },
    down: IMPOSSIBLE,
  },
})
