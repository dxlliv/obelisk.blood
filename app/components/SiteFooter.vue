<script setup>
const llmsUrl = useRuntimeConfig().app.baseURL + 'llms.txt'
</script>

<template>
  <footer class="bs-footer">
    <div class="bs-copyright">
      <a class="dx bs-sig-link" href="https://github.com/dxlliv" aria-label="DXLLIV on GitHub">
        <span class="bs-sig-mark" aria-hidden="true"></span>
      </a>
      <p class="bs-colophon">
        <span>© 2026 DX</span>
        <span class="footer-item"
          ><span aria-hidden="true">·</span><NuxtLink to="/docs">docs</NuxtLink></span
        >
        <span class="footer-item"
          ><span aria-hidden="true">·</span><NuxtLink to="/changelog">changelog</NuxtLink></span
        >
        <span class="footer-item"
          ><span aria-hidden="true">·</span
          ><a href="https://github.com/dxlliv/obelisk.blood">github</a></span
        >
        <span class="footer-item"
          ><span aria-hidden="true">·</span><a :href="llmsUrl">llms.txt</a></span
        >
      </p>
    </div>
  </footer>
</template>
