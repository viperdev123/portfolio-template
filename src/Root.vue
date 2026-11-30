<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, ref } from 'vue'
import App from './App.vue'

// shortcut: hash route (#/quote) แทน vue-router, อัปเกรดเมื่อต้องการ path จริงที่ต้องตั้งค่า server
const QuoteApp = defineAsyncComponent(() => import('./quote/QuoteApp.vue'))
const TocApp = defineAsyncComponent(() => import('./toc/TocApp.vue'))
const BookApp = defineAsyncComponent(() => import('./book/BookApp.vue'))
const quote = ref(location.hash.startsWith('#/quote'))
const toc = ref(location.hash.startsWith('#/toc'))
const book = ref(location.hash.startsWith('#/book'))
const sync = () => { book.value = location.hash.startsWith('#/book'); quote.value = location.hash.startsWith('#/quote'); toc.value = location.hash.startsWith('#/toc') }
addEventListener('hashchange', sync)
onBeforeUnmount(() => removeEventListener('hashchange', sync))
</script>

<template>
  <nav class="hdr" aria-label="เครื่องมือ">
    <b>Portfolio Tools</b>
    <a href="#/" :class="{ on: !quote && !toc && !book }" :aria-current="!quote && !toc && !book ? 'page' : undefined">แถบสารบัญ</a>
    <a href="#/toc" :class="{ on: toc }" :aria-current="toc ? 'page' : undefined">หน้าสารบัญ</a>
    <a href="#/book" :class="{ on: book }" :aria-current="book ? 'page' : undefined">Portfolio เล่ม</a>
    <a href="#/quote" :class="{ on: quote }" :aria-current="quote ? 'page' : undefined">Quote Page Maker</a>
  </nav>
  <BookApp v-if="book" />
  <QuoteApp v-else-if="quote" />
  <TocApp v-else-if="toc" />
  <App v-else />
</template>
