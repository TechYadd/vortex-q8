import fs from 'fs-extra'
import { spawn } from 'node:child_process'

export async function hidePathOnWindows(targetPath: string): Promise<void> {
  if (process.platform !== 'win32') return
  const exists = await fs.pathExists(targetPath)
  if (!exists) return
  const stat = await fs.stat(targetPath)

  await new Promise<void>((resolve, reject) => {
    const args = stat.isDirectory()
      ? ['+h', '+s', targetPath, '/s', '/d']
      : ['+h', '+s', targetPath]
    const p = spawn('attrib', args, { windowsHide: true })
    p.on('error', reject)
    p.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error('Failed to hide files.'))
    })
  })
}

