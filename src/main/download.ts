import { app } from 'electron'
import fs from 'fs-extra'
import path from 'node:path'
import { once } from 'node:events'

function extFromUrl(url: string): string {
  try {
    const u = new URL(url)
    const base = path.basename(u.pathname)
    const idx = base.lastIndexOf('.')
    if (idx === -1) return ''
    const ext = base.slice(idx).toLowerCase()
    if (ext === '.zip' || ext === '.vpack') return ext
    return ''
  } catch {
    return ''
  }
}

export async function downloadPackToCache(params: {
  packId: string
  url: string
  accessCode: string | null
  onProgress: (currentBytes: number, totalBytes: number) => void
}): Promise<string> {
  const { packId, url, accessCode, onProgress } = params
  const cacheDir = path.join(app.getPath('userData'), 'pack-cache')
  await fs.ensureDir(cacheDir)

  const ext = extFromUrl(url) || '.bin'
  const outPath = path.join(cacheDir, `${packId}${ext}`)

  const doFetch = async (existingBytes: number): Promise<Response> => {
    const headers: Record<string, string> = {}
    if (accessCode && accessCode.trim()) headers.Authorization = `Bearer ${accessCode.trim()}`
    if (existingBytes > 0) headers.Range = `bytes=${existingBytes}-`
    return await fetch(url, { headers })
  }

  let existing = 0
  if (await fs.pathExists(outPath)) {
    const stat = await fs.stat(outPath)
    existing = stat.isFile() ? stat.size : 0
  }

  let res = await doFetch(existing)
  if (res.status === 416 && existing > 0) {
    await fs.remove(outPath)
    existing = 0
    res = await doFetch(0)
  }
  if (!(res.status === 200 || res.status === 206)) throw new Error(`Download failed (HTTP ${res.status}).`)

  const acceptResume = existing > 0 && res.status === 206
  if (existing > 0 && !acceptResume && res.status === 200) {
    existing = 0
  }

  const contentLengthHeader = res.headers.get('content-length')
  const contentLength = contentLengthHeader ? Number(contentLengthHeader) : NaN
  const total = Number.isFinite(contentLength) ? existing + contentLength : Math.max(existing, 1)

  const body = res.body
  if (!body) throw new Error('Download failed (empty body).')

  const writeStream = fs.createWriteStream(outPath, { flags: existing > 0 && acceptResume ? 'a' : 'w' })
  let written = existing
  onProgress(written, total)

  try {
    const reader = (body as ReadableStream<Uint8Array>).getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      if (!writeStream.write(value)) await once(writeStream, 'drain')
      written += value.byteLength
      onProgress(written, total)
    }
  } finally {
    writeStream.end()
    await once(writeStream, 'finish')
  }

  return outPath
}
