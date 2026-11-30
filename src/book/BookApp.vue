<script setup lang="ts">
import { onBeforeUnmount, ref, watch, nextTick } from 'vue'
import { PageFlip } from 'page-flip'
import { readImage } from '../shared/export'

interface Pg { id: number; src: string; w: number; h: number; name: string }

const pages = ref<Pg[]>([])
const cur = ref(0)
const cover = ref(true)
const busy = ref('')
const err = ref('')
const host = ref<HTMLElement>()
let book: PageFlip | undefined
let n = 0

// A4 เป็นค่าเริ่มต้น; ถ้ามีหน้าแล้วใช้สัดส่วนของหน้าแรก
const ratio = () => pages.value.length ? pages.value[0].h / pages.value[0].w : 1.414

async function pdfPages(f: File): Promise<Pg[]> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const doc = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise
  const out: Pg[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    busy.value = `${f.name}: หน้า ${i}/${doc.numPages}`
    const p = await doc.getPage(i)
    const base = p.getViewport({ scale: 1 })
    const vp = p.getViewport({ scale: Math.min(2, 1600 / Math.max(base.width, base.height)) })
    const c = document.createElement('canvas')
    c.width = Math.round(vp.width); c.height = Math.round(vp.height)
    await p.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport: vp }).promise
    out.push({ id: ++n, src: c.toDataURL('image/jpeg', .9), w: c.width, h: c.height, name: `${f.name} #${i}` })
  }
  return out
}

async function onFiles(e: Event) {
  const el = e.target as HTMLInputElement
  err.value = ''
  try {
    for (const f of el.files ?? []) {
      if (f.type === 'application/pdf') pages.value.push(...await pdfPages(f))
      else { const r = await readImage(f); pages.value.push({ id: ++n, ...r, name: f.name }) }
    }
  } catch (x: any) { err.value = 'นำเข้าไม่สำเร็จ: ' + (x.message ?? x) } finally { busy.value = ''; el.value = '' }
}

const del = (i: number) => pages.value.splice(i, 1)
function move(i: number, d: number) {
  const j = i + d
  if (j < 0 || j >= pages.value.length) return
  ;[pages.value[i], pages.value[j]] = [pages.value[j], pages.value[i]]
}

// สร้างเล่มใหม่ทุกครั้งที่หน้า/ตัวเลือกเปลี่ยน (page-flip ไม่รองรับการแก้หน้าสด)
async function build() {
  book?.destroy(); book = undefined
  await nextTick()
  if (!host.value || !pages.value.length) return
  // destroy() ถอด element แม่ออกจาก DOM จึงสร้าง element ใหม่ให้ทุกครั้ง
  const el = document.createElement('div')
  el.dataset.testid = 'book'
  host.value.replaceChildren(el)
  const k = ratio(), h = Math.min(innerHeight * .7, 900), w = Math.round(h / k)
  book = new PageFlip(el, { width: w, height: h, size: 'stretch', minWidth: 200, maxWidth: 1000, minHeight: 280, maxHeight: 1400, showCover: cover.value, maxShadowOpacity: .5, mobileScrollSupport: false })
  book.loadFromImages(pages.value.map(p => p.src))
  book.on('flip', e => { cur.value = e.data })
  cur.value = 0
}
watch([pages, cover], build, { deep: true })
onBeforeUnmount(() => book?.destroy())
</script>

<template>
  <div class="layout">
    <main class="stage book-stage">
      <div v-if="!pages.length" class="hint">เพิ่มรูปหรือ PDF ที่แผงด้านขวา แล้วหนังสือจะแสดงที่นี่</div>
      <div class="book-wrap" v-show="pages.length"><div ref="host"></div></div>
      <div v-if="pages.length" class="q-tools">
        <button @click="book?.flipPrev()" aria-label="หน้าก่อน">◀</button>
        <span>หน้า {{ cur + 1 }} / {{ pages.length }}</span>
        <button @click="book?.flipNext()" aria-label="หน้าถัดไป">▶</button>
      </div>
      <p class="hint">ลากมุมหน้าหรือคลิกเพื่อพลิก</p>
    </main>

    <aside class="panel">
      <h1>Portfolio เล่ม</h1>
      <details open><summary>เพิ่มหน้า ({{ pages.length }})</summary>
        <div class="group">
          <label class="drop">เลือกรูป (PNG/JPG/WebP) หรือ PDF
            <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" multiple hidden @change="onFiles" data-testid="book-files" />
          </label>
          <p v-if="busy" class="hint">{{ busy }}</p>
          <p v-if="err" class="warn">{{ err }}</p>
          <label class="f row"><span>หน้าแรกเป็นปก (เดี่ยว)</span><input type="checkbox" v-model="cover" /></label>
        </div>
      </details>
      <details open><summary>ลำดับหน้า</summary>
        <div class="group">
          <div v-for="(p, i) in pages" :key="p.id" class="tabrow">
            <div class="top">
              <img :src="p.src" alt="" style="height:40px" />
              <span style="flex:1;overflow:hidden;text-overflow:ellipsis">{{ i + 1 }}. {{ p.name }}</span>
              <button @click="move(i, -1)" :disabled="!i" aria-label="เลื่อนขึ้น">↑</button>
              <button @click="move(i, 1)" :disabled="i === pages.length - 1" aria-label="เลื่อนลง">↓</button>
              <button @click="del(i)" aria-label="ลบ">✕</button>
            </div>
          </div>
        </div>
      </details>
    </aside>
  </div>
</template>
