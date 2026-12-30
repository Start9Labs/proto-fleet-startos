import { FileHelper, utils, z } from '@start9labs/start-sdk'
import { randomBytes } from 'node:crypto'
import { sdk } from '../sdk'
import { profiles } from '../utils'

const shape = z.looseObject({
  // Never re-roll these: the master key encrypts stored miner credentials.
  dbPassword: z
    .string()
    .catch(utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 32 })),
  // fleetd decodes it as standard base64 of exactly 32 bytes.
  encryptMasterKey: z.string().catch(randomBytes(32).toString('base64')),
  adminPassword: z.string().optional().catch(undefined),
  // false while a rotated adminPassword has not yet reached Proto Fleet.
  adminPasswordApplied: z.boolean().catch(false),
  profile: z.enum(profiles).catch('mini'),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: 'store.json' },
  shape,
)
