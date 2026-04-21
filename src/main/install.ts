import { app } from 'electron'
import fs from 'fs-extra'
import path from 'node:path'
import yauzl from 'yauzl'
import { pipeline } from 'node:stream/promises'
import { isVPackFile, decryptVPackToFile } from './vpack'
import { hidePathOnWindows } from './hide'
import { InstallProgress, InstallResult } from '../shared/types'

type InstallManifest = {
  packId: string
  roots: {
    fivem: string
    gta: string | null
  }
  installedAt: number
  backupRoots: {
    fivem: string
    gta: string
  }
  files: Array<{ root: 'fivem' | 'gta'; rel: string }>
}

async function writeInstallManifest(manifest: InstallManifest): Promise<void> {
  const dir = path.join(app.getPath('userData'), 'installs')
  await fs.ensureDir(dir)
  const outPath = path.join(dir, `${manifest.packId}.json`)
  await fs.writeJson(outPath, manifest, { spaces: 2 })
}

function safeRelativePath(zipEntryName: string): string | null {
  const normalized = zipEntryName.replace(/\\/g, '/')
  if (normalized.startsWith('/')) return null
  const parts = normalized.split('/').filter(Boolean)
  if (parts.length === 0) return null
  if (parts.some((p) => p === '.' || p === '..')) return null
  return parts.join(path.sep)
}

function withinRoot(root: string, candidatePath: string): boolean {
  const resolvedRoot = path.resolve(root)
  const resolvedCandidate = path.resolve(candidatePath)
  const rel = path.relative(resolvedRoot, resolvedCandidate)
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel)
}

export async function installZipPack(params: {
  packId: string
  zipPath: string
  targetRoot: string
  gtaRoot: string | null
  hideInstalledFiles: boolean
  onProgress: (p: InstallProgress) => void
}): Promise<InstallResult> {
  const { packId, zipPath, targetRoot, gtaRoot, hideInstalledFiles, onProgress } = params

  const exists = await fs.pathExists(targetRoot)
  if (!exists) return { ok: false, message: 'Game location does not exist.' }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupRootFivem = path.join(app.getPath('userData'), 'backups', stamp, packId, 'fivem')
  const backupRootGta = path.join(app.getPath('userData'), 'backups', stamp, packId, 'gta')
  const writtenFiles: Array<{ root: 'fivem' | 'gta'; rel: string }> = []

  const openZip = (): Promise<yauzl.ZipFile> =>
    new Promise((resolve, reject) => {
      yauzl.open(zipPath, { lazyEntries: true, autoClose: false }, (err, zipfile) => {
        if (err || !zipfile) reject(err ?? new Error('Failed to open zip.'))
        else resolve(zipfile)
      })
    })

  const zipfile = await openZip()
  const total = zipfile.entryCount
  let current = 0
  const topLevelsFivem = new Set<string>()
  const topLevelsGta = new Set<string>()

  onProgress({ packId, phase: 'scan', current: 0, total })

  const closeZip = async () =>
    new Promise<void>((resolve) => {
      zipfile.close()
      resolve()
    })

  try {
    await new Promise<void>((resolve, reject) => {
      zipfile.readEntry()

      zipfile.on('entry', async (entry: yauzl.Entry) => {
        try {
          if (/\/$/.test(entry.fileName)) {
            zipfile.readEntry()
            return
          }

          const rel = safeRelativePath(entry.fileName)
          if (!rel) throw new Error(`Unsafe zip entry path: ${entry.fileName}`)

          const relParts = rel.split(path.sep)
          const top = relParts[0]
          const rootKind: 'fivem' | 'gta' = top.toLowerCase() === 'enb' ? 'gta' : 'fivem'
          if (rootKind === 'gta' && !gtaRoot) {
            throw new Error('Set the GTA V location in Settings first.')
          }
          const chosenRoot = rootKind === 'gta' ? (gtaRoot as string) : targetRoot
          const relWithinRoot = rootKind === 'gta' ? relParts.slice(1).join(path.sep) : rel
          if (!relWithinRoot) {
            throw new Error('ENB folder is empty or invalid.')
          }

          const dest = path.join(chosenRoot, relWithinRoot)
          if (!withinRoot(chosenRoot, dest)) {
            throw new Error(`Unsafe destination path: ${entry.fileName}`)
          }
          const topWithin = relWithinRoot.split(path.sep)[0]
          if (rootKind === 'gta') topLevelsGta.add(topWithin)
          else topLevelsFivem.add(topWithin)

          onProgress({ packId, phase: 'backup', current, total, currentFile: relWithinRoot })

          const destExists = await fs.pathExists(dest)
          if (destExists) {
            const stat = await fs.stat(dest)
            if (stat.isFile()) {
              const backupDest = path.join(rootKind === 'gta' ? backupRootGta : backupRootFivem, relWithinRoot)
              await fs.ensureDir(path.dirname(backupDest))
              await fs.copyFile(dest, backupDest)
            }
          }

          onProgress({ packId, phase: 'copy', current, total, currentFile: relWithinRoot })
          await fs.ensureDir(path.dirname(dest))

          await new Promise<void>((res, rej) => {
            zipfile.openReadStream(entry, async (err, readStream) => {
              if (err || !readStream) {
                rej(err ?? new Error('Failed to open zip entry stream.'))
                return
              }
              const writeStream = fs.createWriteStream(dest)
              try {
                await pipeline(readStream, writeStream)
                res()
              } catch (e) {
                rej(e)
              }
            })
          })

          const written = await fs.stat(dest)
          if (typeof entry.uncompressedSize === 'number' && entry.uncompressedSize > 0) {
            if (written.size !== entry.uncompressedSize) {
              throw new Error(`Write verification failed for: ${relWithinRoot}`)
            }
          }

          writtenFiles.push({ root: rootKind, rel: relWithinRoot })
          current += 1
          onProgress({ packId, phase: 'verify', current, total, currentFile: relWithinRoot })
          zipfile.readEntry()
        } catch (e) {
          reject(e)
        }
      })

      zipfile.once('end', () => resolve())
      zipfile.once('error', (e) => reject(e))
    })

    onProgress({ packId, phase: 'done', current: total, total })
    await writeInstallManifest({
      packId,
      roots: { fivem: targetRoot, gta: gtaRoot },
      installedAt: Date.now(),
      backupRoots: { fivem: backupRootFivem, gta: backupRootGta },
      files: writtenFiles
    })
    if (hideInstalledFiles) {
      for (const seg of topLevelsFivem) {
        await hidePathOnWindows(path.join(targetRoot, seg))
      }
      if (gtaRoot) {
        for (const seg of topLevelsGta) {
          await hidePathOnWindows(path.join(gtaRoot, seg))
        }
      }
    }
    return { ok: true, message: 'Installed successfully.' }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Install failed.'
    return { ok: false, message }
  } finally {
    await closeZip()
  }
}

export async function installPack(params: {
  packId: string
  packPath: string
  targetRoot: string
  gtaRoot: string | null
  contentKey: string | null
  hideInstalledFiles: boolean
  onProgress: (p: InstallProgress) => void
}): Promise<InstallResult> {
  const { packId, packPath, targetRoot, gtaRoot, contentKey, hideInstalledFiles, onProgress } = params

  if (isVPackFile(packPath)) {
    if (!contentKey || contentKey.trim().length < 8) {
      return { ok: false, message: 'This pack is encrypted. Set your Content Key in Settings.' }
    }

    const tmpZip = path.join(app.getPath('temp'), 'vortex-q8', `${packId}-${Date.now()}.zip`)
    try {
      onProgress({ packId, phase: 'scan', current: 0, total: 1, currentFile: 'Decrypting...' })
      await decryptVPackToFile({ vpackPath: packPath, outFilePath: tmpZip, passphrase: contentKey })
      return await installZipPack({ packId, zipPath: tmpZip, targetRoot, gtaRoot, hideInstalledFiles, onProgress })
    } finally {
      await fs.remove(tmpZip)
    }
  }

  return await installZipPack({ packId, zipPath: packPath, targetRoot, gtaRoot, hideInstalledFiles, onProgress })
}

