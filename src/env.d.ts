declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const c: DefineComponent<{}, {}, any>
  export default c
}

declare module 'page-flip' {
  export class PageFlip {
    constructor(el: HTMLElement, opts: Record<string, unknown>)
    loadFromImages(urls: string[]): void
    flipNext(): void
    flipPrev(): void
    flip(page: number): void
    getCurrentPageIndex(): number
    getPageCount(): number
    on(ev: string, cb: (e: { data: number }) => void): this
    destroy(): void
  }
}
