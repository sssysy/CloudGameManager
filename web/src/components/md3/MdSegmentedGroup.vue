<script setup lang="ts">
import MdIcon from './MdIcon.vue'

export interface SegmentedOption {
  value: string
  label: string
  icon?: string
  badge?: string | number
}

withDefaults(
  defineProps<{
    modelValue: string
    options: SegmentedOption[]
    size?: 'sm' | 'md'
    fullWidth?: boolean
  }>(),
  {
    size: 'md',
    fullWidth: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()
</script>

<template>
  <div
    class="inline-flex items-center gap-[3px]"
    :class="fullWidth ? 'w-full' : ''"
    role="radiogroup"
  >
    <button
      v-for="(opt, idx) in options"
      :key="opt.value"
      type="button"
      role="radio"
      :aria-checked="modelValue === opt.value"
      class="md-seg-btn md-state-layer inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap cursor-pointer"
      :class="[
        fullWidth ? 'flex-1' : '',
        size === 'sm' ? 'h-8 px-3 text-xs' : 'h-9 px-4 text-xs',
        modelValue === opt.value ? 'is-selected' : '',
        idx === 0 ? 'is-first' : '',
        idx === options.length - 1 ? 'is-last' : '',
      ]"
      @click="emit('update:modelValue', opt.value)"
    >
      <MdIcon
        v-if="opt.icon"
        :name="opt.icon"
        :size="size === 'sm' ? 15 : 17"
        :filled="modelValue === opt.value"
        :weight="modelValue === opt.value ? 550 : 400"
      />
      <MdIcon
        v-else-if="modelValue === opt.value"
        name="check"
        :size="15"
        :weight="600"
      />
      <span>{{ opt.label }}</span>
      <span
        v-if="opt.badge !== undefined && opt.badge !== ''"
        class="rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums opacity-80"
        style="background-color: color-mix(in srgb, currentColor 12%, transparent)"
      >
        {{ opt.badge }}
      </span>
    </button>
  </div>
</template>

<style scoped>
.md-seg-btn {
  background-color: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface-variant);
  border-radius: var(--md-sys-shape-corner-xs);
  transition:
    border-radius var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    background-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-seg-btn.is-first {
  border-top-left-radius: var(--md-sys-shape-corner-full);
  border-bottom-left-radius: var(--md-sys-shape-corner-full);
}

.md-seg-btn.is-last {
  border-top-right-radius: var(--md-sys-shape-corner-full);
  border-bottom-right-radius: var(--md-sys-shape-corner-full);
}

.md-seg-btn.is-selected {
  background-color: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  border-radius: var(--md-sys-shape-corner-full);
  font-weight: 600;
}

.md-seg-btn:active {
  border-radius: 10px;
  transform: scale(0.98);
}
</style>
