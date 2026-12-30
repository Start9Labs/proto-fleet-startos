import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { access } from 'node:fs/promises'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { fleetdDbEnv, updateExtensionsCommand, withPostgres } from '../utils'

export const current = VersionInfo.of({
  version: '0.7.0:0',
  releaseNotes: {
    en_US: `Updated Proto Fleet to 0.7.0. Back up Proto Fleet before you update: the database is converted and cannot be downgraded. The update takes longer with a large history or many miners that are switched off.

- Saved mining pools move to the new pool configurations. Leave your miners switched on during the update, so that their current pool settings are linked too. Any miner that could not be read keeps mining, and can be assigned a configuration in Proto Fleet.
- New: filter and sort miners by pool configuration
- New: schedules link to the results of the commands they ran
- Fix: pools can be configured when Proto Fleet is opened over plain HTTP
- Fix: slow miners get more time to answer before a reading is missed
- Security: miner connections reject redirects, and credentials are kept out of the server logs

[Full release notes](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
    es_ES: `Proto Fleet actualizado a 0.7.0. Haga una copia de seguridad de Proto Fleet antes de actualizar: la base de datos se convierte y no se puede volver a una versión anterior. La actualización tarda más con un historial grande o con muchos mineros apagados.

- Los pools de minería guardados pasan a las nuevas configuraciones de pool. Deje sus mineros encendidos durante la actualización para que también se vinculen sus ajustes de pool actuales. Un minero que no se haya podido leer sigue minando y se le puede asignar una configuración en Proto Fleet.
- Novedad: filtrar y ordenar los mineros por configuración de pool
- Novedad: las programaciones enlazan con los resultados de los comandos que ejecutaron
- Corrección: se pueden configurar pools cuando Proto Fleet se abre por HTTP sin cifrar
- Corrección: los mineros lentos disponen de más tiempo para responder antes de perder una lectura
- Seguridad: las conexiones con los mineros rechazan redirecciones y las credenciales no aparecen en los registros del servidor

[Notas de la versión completas](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
    de_DE: `Proto Fleet auf 0.7.0 aktualisiert. Sichern Sie Proto Fleet vor dem Update: Die Datenbank wird umgewandelt und lässt sich nicht zurückstufen. Mit großem Verlauf oder vielen ausgeschalteten Minern dauert das Update länger.

- Gespeicherte Mining-Pools werden in die neuen Pool-Konfigurationen übernommen. Lassen Sie Ihre Miner während des Updates eingeschaltet, damit auch ihre aktuellen Pool-Einstellungen verknüpft werden. Ein Miner, der nicht gelesen werden konnte, schürft weiter und kann in Proto Fleet einer Konfiguration zugewiesen werden.
- Neu: Miner nach Pool-Konfiguration filtern und sortieren
- Neu: Zeitpläne verlinken auf die Ergebnisse der ausgeführten Befehle
- Behoben: Pools lassen sich konfigurieren, wenn Proto Fleet über einfaches HTTP geöffnet wird
- Behoben: Langsame Miner haben mehr Zeit zu antworten, bevor ein Messwert ausfällt
- Sicherheit: Verbindungen zu Minern lehnen Weiterleitungen ab, und Zugangsdaten erscheinen nicht mehr in den Serverprotokollen

[Vollständige Versionshinweise](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
    pl_PL: `Zaktualizowano Proto Fleet do 0.7.0. Przed aktualizacją wykonaj kopię zapasową Proto Fleet: baza danych jest konwertowana i nie można wrócić do starszej wersji. Aktualizacja trwa dłużej przy dużej historii lub wielu wyłączonych koparkach.

- Zapisane pule wydobywcze są przenoszone do nowych konfiguracji pul. Pozostaw koparki włączone podczas aktualizacji, aby powiązać także ich bieżące ustawienia pul. Koparka, której nie udało się odczytać, nadal kopie i można jej przypisać konfigurację w Proto Fleet.
- Nowość: filtrowanie i sortowanie koparek według konfiguracji puli
- Nowość: harmonogramy prowadzą do wyników wykonanych poleceń
- Poprawka: pule można konfigurować, gdy Proto Fleet jest otwarte przez zwykłe HTTP
- Poprawka: wolne koparki mają więcej czasu na odpowiedź, zanim odczyt zostanie pominięty
- Bezpieczeństwo: połączenia z koparkami odrzucają przekierowania, a dane logowania nie trafiają do dzienników serwera

[Pełne informacje o wydaniu](https://github.com/block/proto-fleet/releases/tag/v0.7.0)`,
    fr_FR: `Proto Fleet mis à jour vers 0.7.0. Sauvegardez Proto Fleet avant la mise à jour : la base de données est convertie et ne peut pas revenir à une version antérieure. La mise à jour est plus longue avec un historique volumineux ou de nombreux mineurs éteints.

- Les pools de minage enregistrés passent dans les nouvelles configurations de pool. Laissez vos mineurs allumés pendant la mise à jour afin que leurs réglages de pool actuels soient aussi associés. Un mineur qui n’a pas pu être lu continue de miner et peut recevoir une configuration dans Proto Fleet.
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
      const hasDatabase = await access(
        sdk.volumes.db.subpath('data/PG_VERSION'),
      ).then(
        () => true,
        () => false,
      )
      if (!hasDatabase) return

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
              const res = await fleet.exec(
                [
                  '/app/fleet-db-transition',
                  'import-pool-configurations',
                  `--organization-id=${id}`,
                ],
                { env, timeout: null },
              )
              // It also exits nonzero, after committing the rest, when it
              // reports miners it could not read.
              const report = res.stdout.toString().trim()
              if (res.exitCode !== 0 && !report) {
                throw new Error(
                  `Importing the saved pools failed: ${res.stderr.toString()}`,
                )
              }
              console.info(`Pool import report: ${report}`)
            }
          },
        )
      })
    },
    down: IMPOSSIBLE,
  },
})
