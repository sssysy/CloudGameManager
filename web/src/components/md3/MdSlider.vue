<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    step?: number
    label?: string
    unit?: string
    disabled?: boolean
  }>(),
  {
    min: 0,
    max: 100,
    step: 1,
    label: '',
    unit: '',
    disabled: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void
}>()

const percent = computed(() => {
  const span = props.max - props.min
  if (span <= 0) return 0
  return Math.max(0, Math.min(100, ((props.modelValue - props.min) / span) * 100))
})

function onInput(evt: Event) {
  const val = Number((evt.target as HTMLInputElement).value)
  emit('update:modelValue', val)
}
</script>

<template>
  <div class="space-y-2" :class="{ 'opacity-45 pointer-events-none': disabled }">
    <div v-if="label" class="flex items-center justify-between text-xs">
      <span class="font-medium">{{ label }}</span>
      <span class="font-mono md-muted tabular-nums">{{ modelValue }}{{ unit }}</span>
    </div>

    <div class="relative flex h-7 w-full items-center select-none">
      <!-- Active Track -->
      <div
        class="h-3 rounded-l-full rounded-r-[4px] transition-[width] duration-75"
        :style="{
          width: `calc(${percent}% - 6px)`,
          minWidth: percent > 2 ? '4px' : '0px',
          backgroundColor: 'var(--md-sys-color-primary)',
        }"
      />

      <!-- Gap + Vertical M3E Pill Handle -->
      <div
        class="md-slider-handle mx-1.5 h-7 w-1.5 shrink-0 rounded-full"
        style="background-color: var(--md-sys-color-primary)"
      />

      <!-- Inactive Track -->
      <div
        class="relative h-3 flex-1 rounded-l-[4px] rounded-r-full overflow-hidden"
        style="background-color: var(--md-sys-control-bg)"
      >
        <span
          v-if="percent < 96"
          class="absolute right-1.5 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full opacity-75"
          style="background-color: var(--md-sys-color-primary)"
        />
      </div>

      <!-- Accessible Range Input Overlay -->
      <input
        type="range"
        :value="modelValue"
        :min="min"
        :max="max"
        :step="step"
        :disabled="disabled"
        class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        @input="onInput"
      />
    </div>
  </div>
</template>

<style scoped>
.md-slider-handle {
  transition:
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    width var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

div:has(> input:active) .md-slider-handle {
  transform: scaleY(1.12);
  width: 4px;
}
</style>
