export function mountInk(baseURL = '/') {
  const controller = new AbortController()
  let disposed = false,
    cleanup = () => {}
  // Static rendering of Blood's hero ink shader. Shader and noise algorithm
  // adapted from anomalyco/blood, site/app/ex_hero_ink.blood (MIT).
  const canvas = document.querySelector('#ink-background')
  const hero = document.querySelector('.bs-hero')
  const mark = document.querySelector('.bs-lockup-drop')

  function noiseTexture() {
    const size = 128,
      bytes = new Uint8Array(size * size * 4)
    let seed = 0x9e3779b9
    function next() {
      seed = (seed + 0x6d2b79f5) >>> 0
      const a = seed ^ (seed >>> 15),
        b = 1 | seed
      const t0 = Math.imul(a, b)
      const t1 = t0 ^ (t0 + Math.imul(t0 ^ (t0 >>> 7), 61 | t0))
      return ((t1 ^ (t1 >>> 14)) >>> 0) / 4294967296
    }
    const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
    for (let ch = 0; ch < 4; ch++) {
      const grid = Array.from({ length: 64 }, next)
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const gx = (x / size) * 8,
            gy = (y / size) * 8
          const ix = Math.floor(gx),
            iy = Math.floor(gy),
            fx = ease(gx - ix),
            fy = ease(gy - iy)
          const a = grid[iy * 8 + ix],
            b = grid[iy * 8 + ((ix + 1) % 8)]
          const c = grid[((iy + 1) % 8) * 8 + ix],
            d = grid[((iy + 1) % 8) * 8 + ((ix + 1) % 8)]
          const top = a + (b - a) * fx,
            bottom = c + (d - c) * fx
          bytes[(y * size + x) * 4 + ch] = Math.round((top + (bottom - top) * fy) * 255)
        }
    }
    return bytes
  }

  async function startInk() {
    if (!canvas || !hero || !mark) return
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false })
    if (!gl) return
    const response = await fetch(baseURL + 'blood/hero.frag', { signal: controller.signal })
    if (!response.ok || disposed) return
    function compile(type, source) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(shader)
        gl.deleteShader(shader)
        throw new Error(error)
      }
      return shader
    }
    const program = gl.createProgram()
    const vertex = compile(
      gl.VERTEX_SHADER,
      `#version 300 es
    out vec2 v_uv;
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      v_uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }`,
    )
    const fragment = compile(gl.FRAGMENT_SHADER, await response.text())
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    function texture(unit, size, bytes, repeat) {
      const tex = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE)
    }
    texture(0, 128, noiseTexture(), true)
    texture(1, 1, new Uint8Array([128, 128, 128, 128]), false)
    const uniform = (name) => gl.getUniformLocation(program, name)
    gl.uniform1i(uniform('uNoise'), 0)
    gl.uniform1i(uniform('uField'), 1)
    gl.uniform1f(uniform('uTime'), 0)
    gl.uniform1f(uniform('uEmerge'), 1)
    gl.uniform1f(uniform('uStir'), 0)
    const pulses = new Float32Array(24)
    for (let i = 0; i < 6; i++) pulses[i * 4 + 2] = -1
    gl.uniform4fv(uniform('uPulses[0]'), pulses)
    function draw() {
      const rect = canvas.getBoundingClientRect(),
        drop = mark.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const scale = Math.min(
        devicePixelRatio * 0.5,
        Math.sqrt(1100000 / Math.max(1, rect.width * rect.height)),
      )
      const width = Math.max(1, Math.round(rect.width * scale)),
        height = Math.max(1, Math.round(rect.height * scale))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, width, height)
      gl.uniform2f(uniform('uRes'), width, height)
      gl.uniform1f(uniform('uScale'), scale)
      gl.uniform2f(
        uniform('uDrop'),
        drop.left - rect.left + drop.width / 2,
        drop.top - rect.top + drop.height * 0.62,
      )
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      canvas.dataset.shown = ''
    }
    let frame
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(hero)
    addEventListener('resize', schedule)
    cleanup = () => {
      observer.disconnect()
      removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
      gl.deleteProgram(program)
    }
    await document.fonts.ready
    if (!disposed) draw()
  }
  // The page remains readable when WebGL is unavailable.
  startInk().catch(() => {})
  return () => {
    disposed = true
    controller.abort()
    cleanup()
  }
}
