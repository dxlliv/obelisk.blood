export function mountSetup() {
  const controller = new AbortController()
  const listen = (target, type, handler) =>
    target.addEventListener(type, handler, { signal: controller.signal })
  const tabs = [...document.querySelectorAll('[data-mode]')]
  const panel = document.querySelector('#setup')
  const command = document.querySelector('#command-text')
  const copy = document.querySelector('#copy')
  const label = document.querySelector('#copy-label')
  const instructions = {
    agent: 'Set up https://github.com/dxlliv/obelisk.blood and read its README.',
    terminal: 'git clone https://github.com/dxlliv/obelisk.blood.git && cd obelisk.blood && npm ci',
  }
  let mode = 'agent',
    timer
  function selectTab(tab) {
    mode = tab.dataset.mode
    tabs.forEach((t) => {
      t.setAttribute('aria-selected', String(t === tab))
      t.tabIndex = t === tab ? 0 : -1
    })
    panel.setAttribute('aria-labelledby', tab.id)
    const text = instructions[mode],
      match = text.match(/https:\/\/[^ ]+/)
    command.replaceChildren()
    if (match) {
      command.append(text.slice(0, match.index))
      const url = document.createElement('span')
      url.className = 'start-url'
      match[0].split('/').forEach((part, i) => {
        if (i) {
          url.append('/')
          url.append(document.createElement('wbr'))
        }
        url.append(part)
      })
      command.append(url, text.slice(match.index + match[0].length))
    } else command.textContent = text
    label.textContent = 'copy'
  }
  tabs.forEach((tab, i) => {
    tab.tabIndex = i === 0 ? 0 : -1
    listen(tab, 'click', () => selectTab(tab))
    listen(tab, 'keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]
      selectTab(next)
      next.focus()
    })
  })
  listen(copy, 'click', async () => {
    try {
      await navigator.clipboard.writeText(instructions[mode])
      label.textContent = 'copied'
    } catch {
      label.textContent = 'copy unavailable'
    }
    clearTimeout(timer)
    timer = setTimeout(() => {
      label.textContent = 'copy'
    }, 1800)
  })

  return () => {
    controller.abort()
    clearTimeout(timer)
  }
}
