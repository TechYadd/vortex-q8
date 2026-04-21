import crypto from 'node:crypto'
import { open } from 'node:fs/promises'
import path from 'node:path'
import fs from 'fs-extra'
import { pipeline } from 'node:stream/promises'

const MAGIC = Buffer.from('VPK1', 'ascii')
const HEADER_LEN = 4 + 1 + 16 + 12 + 16

export function isVPackFile(filePath: string): boolean {
  return filePath.toLowerCase().endsWith('.vpack')
}

export async function decryptVPackToFile(params: {
  vpackPath: string
  outFilePath: string
  passphrase: string
}): Promise<void> {
  const { vpackPath, outFilePath, passphrase } = params
  const file = await open(vpackPath, 'r')
  const header = Buffer.alloc(HEADER_LEN)
  try {
    await file.read(header, 0, HEADER_LEN, 0)
  } finally {
    await file.close()
  }

  const magic = header.subarray(0, 4)
  if (!magic.equals(MAGIC)) throw new Error('Invalid pack file (bad magic).')

  const version = header.readUInt8(4)
  if (version !== 1) throw new Error('Unsupported pack file version.')

  const salt = header.subarray(5, 21)
  const nonce = header.subarray(21, 33)
  const tag = header.subarray(33, 49)

  const key = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(passphrase, salt, 32, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey as Buffer)
    })
  })

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce)
  decipher.setAuthTag(tag)

  await fs.ensureDir(path.dirname(outFilePath))
  const input = fs.createReadStream(vpackPath, { start: HEADER_LEN })
  const output = fs.createWriteStream(outFilePath)
  await pipeline(input, decipher, output)
}
