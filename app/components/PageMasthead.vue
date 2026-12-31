<script setup>
defineProps({ title: String, description: String })
</script>
<template>
  <header class="interior-head">
    <svg class="bs-ink-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <filter
          id="bs-ink"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
          color-interpolation-filters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.025 0.0325"
            numOctaves="2"
            seed="3"
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale="1.9"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
    <NuxtLink to="/" class="bs-lockup" aria-label="Obelisk Blood home">
      <svg
        class="bs-lockup-drop"
        aria-hidden="true"
        viewBox="354 297.48 316 450.54"
        fill="currentColor"
      >
        <path
          d="M494.75 307.36 A20 20 0 0 1 529.25 307.36 L648.24 510 A158 158 0 1 1 375.76 510 Z"
        />
      </svg>
      <span class="bs-lockup-mark">
        <svg
          class="bs-lockup-word"
          aria-hidden="true"
          viewBox="0 0 1350 347.19"
          preserveAspectRatio="none"
          style="aspect-ratio: 1350 / 347.19"
        >
          <text
            x="0"
            y="347.19"
            textLength="1350"
            lengthAdjust="spacingAndGlyphs"
            font-size="404"
            fill="currentColor"
          >
            OBELISK
          </text>
        </svg>
      </span>
    </NuxtLink>
    <div class="interior-title">
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
    </div>
  </header>
</template>
