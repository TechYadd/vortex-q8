import { contextBridge, ipcRenderer } from 'electron'
import { AppConfig, InstallProgress, InstallResult } from '../shared/types'

const api = {
  selectFolder: async (): Promise<string | null> => ipcRenderer.invoke('dialog:selectFolder'),
  getConfig: async (): Promise<AppConfig> => ipcRenderer.invoke('config:get'),
  setInstallRoot: async (installRoot: string | null): Promise<AppConfig> =>
    ipcRenderer.invoke('config:setInstallRoot', installRoot),
  setGtaRoot: async (gtaRoot: string | null): Promise<AppConfig> =>
    ipcRenderer.invoke('config:setGtaRoot', gtaRoot),
  setContentKey: async (contentKey: string | null): Promise<AppConfig> =>
    ipcRenderer.invoke('config:setContentKey', contentKey),
  setAccessCode: async (accessCode: string | null): Promise<AppConfig> =>
    ipcRenderer.invoke('config:setAccessCode', accessCode),
  setHideInstalledFiles: async (hideInstalledFiles: boolean): Promise<AppConfig> =>
    ipcRenderer.invoke('config:setHideInstalledFiles', hideInstalledFiles),
  installPack: async (packId: string): Promise<InstallResult> =>
    ipcRenderer.invoke('install:run', { packId }),
  cleanPack: async (packId: string): Promise<InstallResult> =>
    ipcRenderer.invoke('pack:clean', { packId }),
  installLauncher: async (): Promise<InstallResult> => ipcRenderer.invoke('launcher:install'),
  installReshade: async (): Promise<InstallResult> => ipcRenderer.invoke('reshade:install'),
  onInstallProgress: (listener: (p: InstallProgress) => void) => {
    const wrapped = (_e: unknown, p: InstallProgress) => listener(p)
    ipcRenderer.on('install:progress', wrapped)
    return () => {
      ipcRenderer.off('install:progress', wrapped)
    }
  }
}

contextBridge.exposeInMainWorld('vortexQ8', api)

export type VortexQ8Api = typeof api
