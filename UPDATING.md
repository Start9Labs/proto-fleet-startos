# Updating the upstream version

Upstream is [block/proto-fleet](https://github.com/block/proto-fleet). It publishes no container images, so the package builds two:

- `fleet` (`Dockerfile`) downloads the release's prebuilt server binaries and client build, verified by sha256, and copies upstream's nginx config and host profiles from the `proto-fleet` submodule.
- `timescaledb` builds upstream's own `server/timescaledb/Dockerfile` from the submodule.

## Determining the upstream version

```bash
gh release view -R block/proto-fleet --json tagName -q .tagName
```

Skip the `nightly-*` and `-rc.*` tags, which are prereleases.

## Applying the bump

1. Move the submodule to the new tag:

   ```bash
   git -C proto-fleet fetch --tags && git -C proto-fleet checkout <tag>
   ```

2. In `Dockerfile`, set `PROTO_FLEET_VERSION` to the tag and replace the three checksums with the new release assets':

   ```bash
   for a in proto-fleet-server-<tag>-amd64.tar.gz proto-fleet-server-<tag>-arm64.tar.gz proto-fleet-client-<tag>.tar.gz; do
     curl -sL "https://github.com/block/proto-fleet/releases/download/<tag>/$a" | sha256sum
   done
   ```

3. Diff upstream's deployment between the two tags and carry anything that changed into the package:

   ```bash
   git -C proto-fleet diff <old-tag> <tag> -- deployment-files/docker-compose.yaml server/docker-compose.base.yaml deployment-files/server/Dockerfile deployment-files/client
   ```

   - fleetd environment variables and their values → `startos/main.ts`
   - postgres command-line flags, and the defaults of keys a profile can override → `postgresArgs` and `profileDefaults` in `startos/utils.ts`
   - files the server image ships (plugins, configs) → `Dockerfile`
   - the `FROM` tag in `deployment-files/client/Dockerfile` → both `nginx` stages in `Dockerfile`

4. Set the `timescaledb` image's `buildArgs` in `startos/manifest/index.ts`. They override the version `ARG`s in upstream's `server/timescaledb/Dockerfile`, which may be older than what this package has already released. Never go below the TimescaleDB or toolkit version of the last release: a database upgraded by it will not open on an older one. Check that each version exists for amd64 and arm64, and that the TimescaleDB build's suffix (`-1807`) matches the PostgreSQL minor (18.7). Once upstream's pins are at least as new, drop the `buildArgs`.

5. Read upstream's `docs/development/migrations.md` for the range. fleetd applies schema migrations itself, but any `fleet-db-transition` step it asks an operator to run has to go in the version's `migrations.up`.

6. Set `startos/versions/current.ts` to the tag without its `v`, at downstream revision `0`.
