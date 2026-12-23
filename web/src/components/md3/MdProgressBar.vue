<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    value?: number
    tone?: 'primary' | 'ok' | 'err' | 'warn'
    wavy?: boolean
    height?: number
  }>(),
  {
    value: 0,
    tone: 'primary',
    wavy: false,
    height: 8,
  },
)

const clamped = computed(() => Math.max(0, Math.min(100, Number(props.value) || 0)))

const activeColor = computed(() => {
  switch (props.tone) {
    case 'ok':
      return 'var(--md-sys-color-ok-solid)'
    case 'err':
      return 'var(--md-sys-color-error)'
    case 'warn':
      return 'var(--md-sys-color-warn-solid)'
    default:
      return 'var(--md-sys-color-primary)'
  }
})
</script>

<template>
  <div class="relative flex w-full items-center gap-1.5" :style="{ height: `${Math.max(height, wavy ? 12 : height)}px` }">
    <!-- Expressive wavy active segment -->
    <template v-if="wavy && clamped > 0 && clamped < 100">
      <div
        class="relative h-full overflow-hidden transition-[width] duration-300"
        :style="{ width: `${clamped}%`, minWidth: '18px' }"
      >
        <svg
          class="md-wave-svg h-full w-[200%]"
          viewBox="0 0 240 12"
          preserveAspectRatio="none"
        >
          <path
            d="M0 6 Q 10 1, 20 6 T 40 6 T 60 6 T 80 6 T 100 6 T 120 6 T 140 6 T 160 6 T 180 6 T 200 6 T 220 6 T 240 6"
            fill="none"
            :stroke="activeColor"
            stroke-width="3.2"
            stroke-linecap="round"
          />
        </svg>
      </div>
      <div
        class="relative flex-1 rounded-full overflow-hidden"
        :style="{
          height: `${Math.min(height, 6)}px`,
          backgroundColor: 'var(--md-sys-color-surface-container-highest)',
        }"
      >
        <span
          class="absolute right-0.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full"
          :style="{ backgroundColor: activeColor }"
        />
      </div>
    </template>

    <!-- Standard MD3 rounded linear progress track -->
    <template v-else>
      <div
        class="relative w-full overflow-hidden rounded-full"
        :style="{
          height: `${height}px`,
          backgroundColor: 'var(--md-sys-color-surface-container-highest)',
        }"
      >
        <div
          class="h-full rounded-full transition-[width] duration-300"
          :style="{
            width: `${clamped}%`,
            backgroundColor: activeColor,
            transitionTimingFunction: 'var(--md-sys-motion-spring-fast-spatial)',
          }"
        />
        <span
          v-if="clamped < 98"
          class="absolute right-1 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full opacity-75"
          :style="{ backgroundColor: activeColor }"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
.md-wave-svg {
  animation: md-wave-slide 1.8s linear infinite;
}

@keyframes md-wave-slide {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-33.333%);
  }
}
</style>
