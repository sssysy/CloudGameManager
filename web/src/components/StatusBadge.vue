<script setup lang="ts">
import { computed } from 'vue'
import MdIcon from './md3/MdIcon.vue'

const props = defineProps<{
  tone?: 'ok' | 'warn' | 'err' | 'info' | 'muted'
  pulse?: boolean
  label: string
  icon?: string
}>()

const badgeStyle = computed(() => {
  switch (props.tone) {
    case 'ok':
      return {
        backgroundColor: 'var(--md-sys-color-ok-container)',
        color: 'var(--md-sys-color-on-ok-container)',
      }
    case 'warn':
      return {
        backgroundColor: 'var(--md-sys-color-warn-container)',
        color: 'var(--md-sys-color-on-warn-container)',
      }
    case 'err':
      return {
        backgroundColor: 'var(--md-sys-color-error-container)',
        color: 'var(--md-sys-color-on-error-container)',
      }
    case 'info':
      return {
        backgroundColor: 'var(--md-sys-color-info-container)',
        color: 'var(--md-sys-color-on-info-container)',
      }
    default:
      return {
        backgroundColor: 'var(--md-sys-color-surface-container-highest)',
        color: 'var(--md-sys-color-on-surface-variant)',
      }
  }
})

const dotColor = computed(() => {
  switch (props.tone) {
    case 'ok':
      return 'var(--md-sys-color-ok-solid)'
    case 'warn':
      return 'var(--md-sys-color-warn-solid)'
    case 'err':
      return 'var(--md-sys-color-error)'
    case 'info':
      return 'var(--md-sys-color-info-solid)'
    default:
      return 'var(--md-sys-color-on-surface-variant)'
  }
})
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide whitespace-nowrap tabular-nums"
    :style="badgeStyle"
  >
    <MdIcon v-if="icon" :name="icon" :size="14" filled :weight="500" />
    <span v-else class="relative flex h-2 w-2 shrink-0">
      <span
        v-if="pulse"
        class="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70"
        :style="{ backgroundColor: dotColor }"
      />
      <span
        class="relative inline-flex h-2 w-2 rounded-full"
        :style="{ backgroundColor: dotColor }"
      />
    </span>
    {{ label }}
  </span>
</template>
