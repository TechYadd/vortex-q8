export type PackItem = {
  id: string
  name: string
  addedAt: number
  source:
    | {
        kind: 'local'
        filePath: string
      }
    | {
        kind: 'remote'
        url: string
        cachedPath: string | null
      }
}

export type AppConfig = {
  installRoot: string | null
  gtaRoot: string | null
  contentKey: string | null
  accessCode: string | null
  hideInstalledFiles: boolean
  packs: PackItem[]
}

export type InstallPhase = 'download' | 'scan' | 'backup' | 'copy' | 'verify' | 'done'

export type InstallProgress = {
  packId: string
  phase: InstallPhase
  current: number
  total: number
  currentFile?: string
}

export type InstallResult = {
  ok: boolean
  message: string
}
