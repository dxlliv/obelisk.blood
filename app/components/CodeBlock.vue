<script setup>
const props = defineProps({
  code: { type: String, required: true },
  language: { type: String, default: 'js' },
})
const copied = ref(false)
let timer
const tokens = computed(() =>
  props.code.split('\n').map((line) => {
    const pattern =
      props.language === 'bash'
        ? /(#[^\n]*|"[^"]*"|'[^']*'|(?<!\S)(?:git|cd|npm|npx|node)(?=\s|$))/g
        : /(\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b0x[\da-fA-F]+\b|\b\d+(?:\.\d+)?\b|\b(?:import|from|const|let|await|new|return|async|function)\b|\b[A-Z][\w]*\b)/g
    return line
      .split(pattern)
      .filter((part) => part !== '')
      .map((part) => {
        let kind = ''
        if (/^['"]/.test(part)) kind = 'string'
        else if (/^(?:\/\/|#)/.test(part)) kind = 'comment'
        else if (/^\d/.test(part)) kind = 'number'
        else if (/^[A-Z]/.test(part)) kind = 'type'
        else if (
          /^(?:import|from|const|let|await|new|return|async|function|git|cd|npm|npx|node)$/.test(
            part,
          )
        )
          kind = 'keyword'
        return { text: part, kind }
      })
  }),
)
async function copy() {
  try {
    await navigator.clipboard.writeText(props.code)
    copied.value = true
    clearTimeout(timer)
    timer = setTimeout(() => {
      copied.value = false
    }, 1600)
  } catch {
    copied.value = false
  }
}
onBeforeUnmount(() => clearTimeout(timer))
</script>
<template>
  <div class="code-block">
    <div class="code-bar">
      <span>{{ language === 'bash' ? 'Terminal' : 'JavaScript' }}</span><button
        type="button"
        @click="copy"
      >
        {{ copied ? 'Copied' : 'Copy' }}
      </button>
    </div>
    <pre
      tabindex="0"
    ><code><span v-for="(line, i) in tokens" :key="i" class="code-line"><span class="line-number" aria-hidden="true">{{ i + 1 }}</span><span class="line-source"><span v-for="(token, j) in line" :key="j" :class="token.kind">{{ token.text }}</span></span></span></code></pre>
  </div>
</template>
