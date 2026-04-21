import crypto from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { open } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'

const args = process.argv.slice(2)
const arg = (name) => {
  const idx = args.indexOf(name)
  return idx >= 0 ? args[idx + 1] : null
}

const inPath = arg('--in')
const outPath = arg('--out')
const pass = arg('--pass')

if (!inPath || !outPath || !pass) {
  process.stderr.write('Usage: node scripts/create-vpack.mjs --in input.zip --out output.vpack --pass "KEY"\\n')
  process.exit(1)
}

const MAGIC = Buffer.from('VPK1', 'ascii')
const VERSION = 1
const SALT_LEN = 16
const NONCE_LEN = 12
const TAG_LEN = 16

const salt = crypto.randomBytes(SALT_LEN)
const nonce = crypto.randomBytes(NONCE_LEN)
const key = await new Promise((resolve, reject) => {
  crypto.scrypt(pass, salt, 32, (err, dk) => (err ? reject(err) : resolve(dk)))
})

const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce)
const header = Buffer.concat([
  MAGIC,
  Buffer.from([VERSION]),
  salt,
  nonce,
  Buffer.alloc(TAG_LEN, 0)
])

await new Promise((resolve, reject) => {
  const outDir = path.dirname(outPath)
  import('fs-extra')
    .then((m) => m.default.ensureDir(outDir))
    .then(resolve)
    .catch(reject)
})

const out = createWriteStream(outPath)
out.write(header)

await pipeline(createReadStream(inPath), cipher, out)

const tag = cipher.getAuthTag()
const fh = await open(outPath, 'r+')
try {
  await fh.write(tag, 0, TAG_LEN, MAGIC.length + 1 + SALT_LEN + NONCE_LEN)
} finally {
  await fh.close()
}

process.stdout.write('Created: ' + outPath + '\\n')

