import { app } from 'electron'
import fs from 'fs-extra'
import path from 'node:path'
import { AppConfig } from '../shared/types'

type BuiltInPackDef = {
  id: string
  name: string
  url: string
}

const BUILT_IN_PACK_DEFS: BuiltInPackDef[] = [
  { id: 'g1', name: 'G1 Pack', url: 'https://github.com/TechYadd/vortex-q8/releases/latest/download/g1.zip' },
  { id: 'g2', name: 'G2 Pack', url: 'https://github.com/TechYadd/vortex-q8/releases/latest/download/g2.zip' },
  { id: 'g3', name: 'G3 Pack', url: 'https://github.com/TechYadd/vortex-q8/releases/latest/download/g3.zip' }
]

const BUILT_IN_PACKS: AppConfig['packs'] = BUILT_IN_PACK_DEFS.map((d) => {
  return {
    id: d.id,
    name: d.name,
    addedAt: Date.now(),
    source: { kind: 'remote' as const, url: d.url, cachedPath: null }
  }
})

const DEFAULT_CONFIG: AppConfig = {
  installRoot: null,
  gtaRoot: null,
  contentKey: null,
  accessCode: null,
  hideInstalledFiles: true,
  packs: BUILT_IN_PACKS
}

function configPath(): string {
  return path.join(app.getPath('userData'), 'config.json')
}

export async function readConfig(): Promise<AppConfig> {
  try {
    const p = configPath()
    const exists = await fs.pathExists(p)
    if (!exists) return { ...DEFAULT_CONFIG }
    const data: unknown = await fs.readJson(p)

    const isRecord = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null
    const root = isRecord(data) ? data : {}

    return {
      installRoot: typeof root.installRoot === 'string' ? root.installRoot : null,
      gtaRoot: typeof root.gtaRoot === 'string' ? root.gtaRoot : null,
      contentKey: typeof root.contentKey === 'string' ? root.contentKey : null,
      accessCode: typeof root.accessCode === 'string' ? root.accessCode : null,
      hideInstalledFiles:
        typeof root.hideInstalledFiles === 'boolean' ? root.hideInstalledFiles : DEFAULT_CONFIG.hideInstalledFiles,
      packs: BUILT_IN_PACKS
    }
  } catch {
    return { ...DEFAULT_CONFIG }
  }
}

export async function writeConfig(next: AppConfig): Promise<void> {
  const p = configPath()
  await fs.ensureDir(path.dirname(p))
  const tmp = `${p}.tmp`
  await fs.writeJson(tmp, { ...next, packs: BUILT_IN_PACKS }, { spaces: 2 })
  await fs.move(tmp, p, { overwrite: true })
}

export async function updateConfig(
  updater: (prev: AppConfig) => AppConfig
): Promise<AppConfig> {
  const prev = await readConfig()
  const next = updater(prev)
  await writeConfig({ ...next, packs: BUILT_IN_PACKS })
  return { ...next, packs: BUILT_IN_PACKS }
}
