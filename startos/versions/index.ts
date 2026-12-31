import { VersionGraph } from '@start9labs/start-sdk'
import { current } from './current'
import { v_0_7_0_0 } from './v0.7.0_0'

export const versionGraph = VersionGraph.of({
  current,
  other: [v_0_7_0_0],
})
