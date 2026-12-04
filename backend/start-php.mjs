import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const HOST = process.env.PHP_API_HOST || '127.0.0.1'
const PORT = process.env.PHP_API_PORT || '8081'
const DOCROOT = path.resolve(import.meta.dirname, 'public')

function findPhpBinary() {
  if (process.env.PHP_BIN && fs.existsSync(process.env.PHP_BIN)) {
    return process.env.PHP_BIN
  }
  const onPath = spawnSync('php', ['-v'], { stdio: 'ignore', shell: process.platform === 'win32' })
  if (onPath.status === 0) return 'php'

  const candidates = [
    'C:\\xampp\\php\\php.exe',
    'C:\\php\\php.exe',
    'D:\\xampp\\php\\php.exe',
  ]
  for (const c of candidates) {
    if (fs.existsSync(c)) return c
  }
  return null
}

const phpBin = findPhpBinary()
if (!phpBin) {
  console.error(
    '[API PHP] Tidak menemukan executable PHP. Pasang XAMPP (C:\\xampp\\php\\php.exe) atau tambahkan php ke PATH.',
  )
  process.exit(1)
}

console.log(`[API PHP] Menggunakan ${phpBin}`)
console.log(`[API PHP] Server berjalan di http://${HOST}:${PORT} (docroot: ${DOCROOT})`)

const child = spawn(phpBin, ['-S', `${HOST}:${PORT}`, '-t', DOCROOT], {
  stdio: 'inherit',
})

child.on('exit', (code) => process.exit(code ?? 0))
