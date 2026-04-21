import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { spawn } from 'node:child_process'
import path from 'node:path'
import fs from 'fs-extra'
import { installPack } from './install'
import { downloadPackToCache } from './download'
import { readConfig, updateConfig } from './config'
import { AppConfig, InstallProgress, InstallResult } from '../shared/types'

function sendProgress(progress: InstallProgress): void {
  const windows = BrowserWindow.getAllWindows()
  for (const w of windows) {
    w.webContents.send('install:progress', progress)
  }
}

function withinRoot(root: string, candidatePath: string): boolean {
  const resolvedRoot = path.resolve(root)
  const resolvedCandidate = path.resolve(candidatePath)
  const rel = path.relative(resolvedRoot, resolvedCandidate)
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel)
}

function psSingleQuote(s: string): string {
  return `'${s.replace(/'/g, "''")}'`
}

async function createShortcutWindows(params: {
  shortcutPath: string
  targetPath: string
  iconLocation?: string
}): Promise<void> {
  if (process.platform !== 'win32') return
  await new Promise<void>((resolve, reject) => {
    const cmd = [
      `$WshShell = New-Object -ComObject WScript.Shell;`,
      `$Shortcut = $WshShell.CreateShortcut(${psSingleQuote(params.shortcutPath)});`,
      `$Shortcut.TargetPath = ${psSingleQuote(params.targetPath)};`,
      params.iconLocation ? `$Shortcut.IconLocation = ${psSingleQuote(`${params.iconLocation},0`)};` : ``,
      `$Shortcut.Save();`
    ]
      .filter((x) => x.trim().length > 0)
      .join(' ')
    const p = spawn(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', cmd],
      { windowsHide: true }
    )
    p.on('error', reject)
    p.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error('Failed to create shortcut.'))
    })
  })
}

async function installLauncherShortcuts(installRoot: string): Promise<void> {
  if (process.platform !== 'win32') return
  const folderName = 'Vortex-v1'
  const shortcutFolder = path.join(installRoot, folderName)
  await fs.ensureDir(shortcutFolder)

  const candidateTargets = [
    path.join(installRoot, 'FiveM.exe'),
    path.join(path.dirname(installRoot), 'FiveM.exe'),
    path.join(path.dirname(path.dirname(installRoot)), 'FiveM.exe'),
    path.join(installRoot, 'FiveM.app', 'FiveM.exe'),
    path.join(path.dirname(installRoot), 'FiveM.app', 'FiveM.exe')
  ]
  const resolvedTarget =
    (await (async () => {
      for (const c of candidateTargets) {
        if (await fs.pathExists(c)) return c
      }
      return null
    })()) ?? installRoot

  const inFolderShortcut = path.join(shortcutFolder, 'FiveM Application Data.lnk')
  await createShortcutWindows({
    shortcutPath: inFolderShortcut,
    targetPath: resolvedTarget,
    iconLocation: app.getPath('exe')
  })

  const desktopShortcut = path.join(app.getPath('desktop'), `${folderName}.lnk`)
  await createShortcutWindows({
    shortcutPath: desktopShortcut,
    targetPath: shortcutFolder,
    iconLocation: app.getPath('exe')
  })
}

async function resolveExtraPackPath(name: string): Promise<string | null> {
  const base = path.join(app.getAppPath(), 'packs')
  const zip = path.join(base, `${name}.zip`)
  const vpack = path.join(base, `${name}.vpack`)
  if (await fs.pathExists(zip)) return zip
  if (await fs.pathExists(vpack)) return vpack
  return null
}

export function registerIpc(): void {
  ipcMain.handle('dialog:selectFolder', async () => {
    const res = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory']
    })
    if (res.canceled || res.filePaths.length === 0) return null
    return res.filePaths[0]
  })

  ipcMain.handle('config:get', async (): Promise<AppConfig> => readConfig())

  ipcMain.handle('config:setInstallRoot', async (_e, installRoot: string | null) => {
    return await updateConfig((prev) => ({ ...prev, installRoot }))
  })

  ipcMain.handle('config:setGtaRoot', async (_e, gtaRoot: string | null) => {
    return await updateConfig((prev) => ({ ...prev, gtaRoot }))
  })

  ipcMain.handle('config:setContentKey', async (_e, contentKey: string | null) => {
    return await updateConfig((prev) => ({ ...prev, contentKey }))
  })

  ipcMain.handle('config:setAccessCode', async (_e, accessCode: string | null) => {
    return await updateConfig((prev) => ({ ...prev, accessCode }))
  })

  ipcMain.handle('config:setHideInstalledFiles', async (_e, hideInstalledFiles: boolean) => {
    return await updateConfig((prev) => ({ ...prev, hideInstalledFiles: Boolean(hideInstalledFiles) }))
  })

  ipcMain.handle('pack:clean', async (_e, args: { packId: string }): Promise<InstallResult> => {
    const cfg = await readConfig()
    if (!cfg.installRoot) return { ok: false, message: 'Set the game location in Settings first.' }
    const manifestPath = path.join(app.getPath('userData'), 'installs', `${String(args?.packId ?? '')}.json`)
    if (!(await fs.pathExists(manifestPath))) return { ok: false, message: 'No install record found for this pack.' }
    const manifest: unknown = await fs.readJson(manifestPath)
    const root = typeof manifest === 'object' && manifest !== null ? (manifest as Record<string, unknown>) : {}
    const roots = typeof root.roots === 'object' && root.roots !== null ? (root.roots as Record<string, unknown>) : {}
    const backups =
      typeof root.backupRoots === 'object' && root.backupRoots !== null ? (root.backupRoots as Record<string, unknown>) : {}

    const fivemRoot =
      typeof roots.fivem === 'string' ? roots.fivem : typeof root.targetRoot === 'string' ? root.targetRoot : cfg.installRoot
    const gtaRoot = typeof roots.gta === 'string' ? roots.gta : null
    const fivemBackup =
      typeof backups.fivem === 'string' ? backups.fivem : typeof root.backupRoot === 'string' ? root.backupRoot : ''
    const gtaBackup = typeof backups.gta === 'string' ? backups.gta : ''

    const rawFiles = Array.isArray(root.files) ? root.files : []
    const files = rawFiles
      .map((x): { root: 'fivem' | 'gta'; rel: string } | null => {
        if (typeof x === 'string') return { root: 'fivem', rel: x }
        if (typeof x !== 'object' || x === null) return null
        const rr = x as Record<string, unknown>
        const rel = typeof rr.rel === 'string' ? rr.rel : null
        const r = rr.root === 'gta' ? 'gta' : rr.root === 'fivem' ? 'fivem' : null
        if (!rel || !r) return null
        return { root: r, rel }
      })
      .filter((x): x is { root: 'fivem' | 'gta'; rel: string } => Boolean(x))

    if (!fivemRoot) return { ok: false, message: 'Invalid install record.' }
    if (cfg.installRoot && path.resolve(cfg.installRoot) !== path.resolve(fivemRoot)) {
      return { ok: false, message: 'Game location does not match the last install record.' }
    }

    if (files.some((f) => f.root === 'gta')) {
      if (!cfg.gtaRoot) return { ok: false, message: 'Set the GTA V location in Settings first.' }
      if (gtaRoot && path.resolve(cfg.gtaRoot) !== path.resolve(gtaRoot)) {
        return { ok: false, message: 'GTA V location does not match the last install record.' }
      }
    }

    for (const f of files) {
      const destRoot = f.root === 'gta' ? (cfg.gtaRoot as string) : fivemRoot
      const dest = path.join(destRoot, f.rel)
      if (!withinRoot(destRoot, dest)) continue
      const chosenBackupRoot = f.root === 'gta' ? gtaBackup : fivemBackup
      const backup = chosenBackupRoot ? path.join(chosenBackupRoot, f.rel) : null
      if (backup && (await fs.pathExists(backup))) {
        await fs.ensureDir(path.dirname(dest))
        await fs.copyFile(backup, dest)
      } else {
        await fs.remove(dest)
      }
    }

    await fs.remove(manifestPath)
    return { ok: true, message: 'Clean completed.' }
  })

  ipcMain.handle('launcher:install', async (): Promise<InstallResult> => {
    const cfg = await readConfig()
    if (!cfg.installRoot) return { ok: false, message: 'Set the game location in Settings first.' }
    try {
      await installLauncherShortcuts(cfg.installRoot)
      return { ok: true, message: 'Launcher installed.' }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Launcher install failed.'
      return { ok: false, message }
    }
  })

  ipcMain.handle('reshade:install', async (): Promise<InstallResult> => {
    const cfg = await readConfig()
    if (!cfg.installRoot) return { ok: false, message: 'Set the game location in Settings first.' }
    const packPath = await resolveExtraPackPath('reshade')
    if (!packPath) return { ok: false, message: 'Reshade pack not found (packs/reshade.zip or packs/reshade.vpack).' }
    const res = await installPack({
      packId: 'reshade',
      packPath,
      targetRoot: cfg.installRoot,
      gtaRoot: cfg.gtaRoot,
      contentKey: cfg.contentKey,
      hideInstalledFiles: cfg.hideInstalledFiles,
      onProgress: (p) => sendProgress(p)
    })
    return res
  })

  ipcMain.handle(
    'install:run',
    async (_e, args: { packId: string }): Promise<InstallResult> => {
      const cfg = await readConfig()
      if (!cfg.installRoot) return { ok: false, message: 'Set the game location in Settings first.' }
      const pack = cfg.packs.find((p) => p.id === args.packId)
      if (!pack) return { ok: false, message: 'Pack not found.' }

      let packPath: string

      if (pack.source.kind === 'local') {
        const packExists = await fs.pathExists(pack.source.filePath)
        if (!packExists) return { ok: false, message: 'Pack file is missing on disk.' }
        packPath = pack.source.filePath
      } else {
        sendProgress({ packId: pack.id, phase: 'download', current: 0, total: 1, currentFile: 'Starting…' })
        try {
          const cached = pack.source.cachedPath
          if (cached && (await fs.pathExists(cached))) {
            packPath = cached
            sendProgress({
              packId: pack.id,
              phase: 'download',
              current: 1,
              total: 1,
              currentFile: 'Using cached file'
            })
          } else {
            const downloadedPath = await downloadPackToCache({
              packId: pack.id,
              url: pack.source.url,
              accessCode: cfg.accessCode,
              onProgress: (currentBytes, totalBytes) => {
                sendProgress({
                  packId: pack.id,
                  phase: 'download',
                  current: currentBytes,
                  total: totalBytes,
                  currentFile: 'Downloading…'
                })
              }
            })
            packPath = downloadedPath
            await updateConfig((prev) => ({
              ...prev,
              packs: prev.packs.map((p) =>
                p.id === pack.id && p.source.kind === 'remote'
                  ? { ...p, source: { ...p.source, cachedPath: downloadedPath } }
                  : p
              )
            }))
          }
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : 'Download failed.'
          return {
            ok: false,
            message
          }
        }
      }

      const res = await installPack({
        packId: pack.id,
        packPath,
        targetRoot: cfg.installRoot,
        gtaRoot: cfg.gtaRoot,
        contentKey: cfg.contentKey,
        hideInstalledFiles: cfg.hideInstalledFiles,
        onProgress: (p) => sendProgress(p)
      })
      if (res.ok) {
        void installLauncherShortcuts(cfg.installRoot).catch(() => undefined)
      }
      return res
    }
  )
}
