import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert'

const srv = spawn('npx', ['vite', '--port', '5199'], { shell: true, stdio: 'ignore' })
await new Promise(r => setTimeout(r, 3000))
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 900 } })
const errs = []; p.on('pageerror', e => errs.push(e.message));
try {
  await p.goto('http://localhost:5199/#/book')
  // PDF 3 หน้าที่สร้างเองด้วย Chromium + รูปจาก sample/
  const pdf = join(mkdtempSync(join(tmpdir(), 'book-')), 't.pdf')
  const q = await b.newPage()
  await q.setContent('<h1 style="page-break-after:always">A</h1><h1 style="page-break-after:always">B</h1><h1>C</h1>')
  await q.pdf({ path: pdf, format: 'A4' })
  const files = [pdf, 'sample/background.jpg']
  await p.setInputFiles('[data-testid=book-files]', files)
  await p.waitForSelector('[data-testid=book] canvas.stf__canvas', { timeout: 20000 })
  const n = await p.locator('.tabrow').count()
  assert.equal(n, 4, 'PDF 3 หน้า + รูป 1')
  await p.getByLabel('หน้าถัดไป').click()
  await p.waitForTimeout(1200)
  assert(!/หน้า 1 \//.test(await p.locator('.q-tools').innerText()), 'พลิกแล้วเลขหน้าต้องเปลี่ยน')
  await p.screenshot({ path: 'docs/book.png' })
  assert.deepEqual(errs, [])
  console.log('book e2e ok, pages =', n)
} finally { await b.close(); srv.kill() }
process.exit(0)
