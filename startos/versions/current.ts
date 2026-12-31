import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.8.0:0',
  releaseNotes: {
    en_US: `Updated Proto Fleet to 0.8.0. If you are updating from 0.6, back up Proto Fleet first: the database is converted and cannot be downgraded.

- New: copy your saved pool configurations to a client's library without recalling the equipment
- New: keep a miner's current pools when you allocate it to a client that has no default pool configuration
- New: clients can save the pools a device reports to their own library
- New: a failed pool connection test says what went wrong
- Fix: connection tests work with pools that expect a subscription before the worker signs in
- Fix: Avalon miners without a controllable LED, such as the Nano 3S, can be paired

[Full release notes](https://github.com/block/proto-fleet/releases/tag/v0.8.0)`,
    es_ES: `Proto Fleet actualizado a 0.8.0. Si actualiza desde 0.6, haga antes una copia de seguridad de Proto Fleet: la base de datos se convierte y no se puede volver a una versión anterior.

- Novedad: copie sus configuraciones de pool guardadas a la biblioteca de un cliente sin retirarle los equipos
- Novedad: conserve los pools actuales de un minero al asignarlo a un cliente sin configuración de pool predeterminada
- Novedad: los clientes pueden guardar en su propia biblioteca los pools que informa un dispositivo
- Novedad: una prueba de conexión fallida con un pool indica qué ha ocurrido
- Corrección: las pruebas de conexión funcionan con pools que esperan una suscripción antes de que el worker inicie sesión
- Corrección: se pueden emparejar los mineros Avalon sin LED controlable, como el Nano 3S

[Notas de la versión completas](https://github.com/block/proto-fleet/releases/tag/v0.8.0)`,
    de_DE: `Proto Fleet auf 0.8.0 aktualisiert. Wenn Sie von 0.6 aktualisieren, sichern Sie Proto Fleet vorher: Die Datenbank wird umgewandelt und lässt sich nicht zurückstufen.

- Neu: Gespeicherte Pool-Konfigurationen in die Bibliothek eines Kunden kopieren, ohne die Geräte zurückzuholen
- Neu: Die aktuellen Pools eines Miners beibehalten, wenn Sie ihn einem Kunden ohne Standard-Pool-Konfiguration zuweisen
- Neu: Kunden können die von einem Gerät gemeldeten Pools in ihrer eigenen Bibliothek speichern
- Neu: Ein fehlgeschlagener Pool-Verbindungstest nennt die Ursache
- Behoben: Verbindungstests funktionieren mit Pools, die vor der Anmeldung des Workers ein Abonnement erwarten
- Behoben: Avalon-Miner ohne steuerbare LED, etwa der Nano 3S, lassen sich koppeln

[Vollständige Versionshinweise](https://github.com/block/proto-fleet/releases/tag/v0.8.0)`,
    pl_PL: `Zaktualizowano Proto Fleet do 0.8.0. Jeśli aktualizujesz z wersji 0.6, najpierw wykonaj kopię zapasową Proto Fleet: baza danych jest konwertowana i nie można wrócić do starszej wersji.

- Nowość: kopiowanie zapisanych konfiguracji pul do biblioteki klienta bez odbierania mu sprzętu
- Nowość: zachowanie obecnych pul koparki przy przydzielaniu jej klientowi bez domyślnej konfiguracji puli
- Nowość: klienci mogą zapisać pule zgłaszane przez urządzenie we własnej bibliotece
- Nowość: nieudany test połączenia z pulą podaje przyczynę
- Poprawka: testy połączenia działają z pulami, które oczekują subskrypcji przed zalogowaniem workera
- Poprawka: można sparować koparki Avalon bez sterowanej diody LED, takie jak Nano 3S

[Pełne informacje o wydaniu](https://github.com/block/proto-fleet/releases/tag/v0.8.0)`,
    fr_FR: `Proto Fleet mis à jour vers 0.8.0. Si vous effectuez la mise à jour depuis 0.6, sauvegardez d’abord Proto Fleet : la base de données est convertie et ne peut pas revenir à une version antérieure.

- Nouveau : copier vos configurations de pool enregistrées dans la bibliothèque d’un client sans lui retirer les équipements
- Nouveau : conserver les pools actuels d’un mineur lorsque vous l’attribuez à un client sans configuration de pool par défaut
- Nouveau : les clients peuvent enregistrer dans leur propre bibliothèque les pools signalés par un appareil
- Nouveau : un test de connexion à un pool qui échoue en indique la cause
- Correction : les tests de connexion fonctionnent avec les pools qui attendent un abonnement avant l’authentification du worker
- Correction : les mineurs Avalon sans LED contrôlable, comme le Nano 3S, peuvent être appairés

[Notes de version complètes](https://github.com/block/proto-fleet/releases/tag/v0.8.0)`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
