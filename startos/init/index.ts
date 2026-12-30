import { sdk } from '../sdk'
import { dependencies } from '../dependencies'
import { setInterfaces } from '../interfaces'
import { versionGraph } from '../versions'
import { actions } from '../actions'
import { restoreInit } from '../backups'
import { recoverLegacyDataVersion } from './recoverLegacyDataVersion'
import { seedFiles } from './seedFiles'
import { watchCredentials } from './watchCredentials'

export const init = sdk.setupInit(
  restoreInit,
  recoverLegacyDataVersion,
  versionGraph,
  seedFiles,
  setInterfaces,
  actions,
  dependencies,
  watchCredentials,
)

export const uninit = sdk.setupUninit(versionGraph)
