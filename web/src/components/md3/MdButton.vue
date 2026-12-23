<script setup lang="ts">
import { computed } from 'vue'
import MdIcon from './MdIcon.vue'

export type MdButtonVariant =
  | 'filled'
  | 'tonal'
  | 'outlined'
  | 'text'
  | 'success'
  | 'danger'
  | 'danger-tonal'
  | 'warn-tonal'

const props = withDefaults(
  defineProps<{
    variant?: MdButtonVariant
    size?: 'sm' | 'md' | 'lg'
    icon?: string
    iconFilled?: boolean
    iconSpin?: boolean
    loading?: boolean
    disabled?: boolean
    iconOnly?: boolean
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    variant: 'tonal',
    size: 'md',
    icon: undefined,
    iconFilled: false,
    iconSpin: false,
    loading: false,
    disabled: false,
    iconOnly: false,
    type: 'button',
  },
)

const iconSize = computed(() => {
  if (props.size === 'sm') return 16
  if (props.size === 'lg') return 20
  return 18
})

const sizeClass = computed(() => {
  if (props.iconOnly) {
    if (props.size === 'sm') return 'h-8 w-8 p-0'
    if (props.size === 'lg') return 'h-12 w-12 p-0'
    return 'h-10 w-10 p-0'
  }
  if (props.size === 'sm') return 'h-8 px-3.5 text-xs gap-1.5'
  if (props.size === 'lg') return 'h-11 px-6 text-sm gap-2'
  return 'h-9 px-4 text-xs gap-1.5'
})

const variantClass = computed(() => `md-btn--${props.variant}`)
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    class="md-btn md-state-layer inline-flex shrink-0 items-center justify-center font-medium select-none whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
    :class="[sizeClass, variantClass, size === 'sm' ? 'md-btn--sm' : '']"
  >
    <MdIcon
      v-if="loading"
      name="progress_activity"
      :size="iconSize"
      :weight="500"
      spin
    />
    <MdIcon
      v-else-if="icon"
      :name="icon"
      :size="iconSize"
      :filled="iconFilled"
      :weight="500"
      :spin="iconSpin"
    />
    <slot />
  </button>
</template>

<style scoped>
.md-btn {
  border-radius: var(--md-sys-shape-corner-full);
  transition:
    border-radius var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    background-color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects),
    color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects),
    border-color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects);
}

.md-btn:active:not(:disabled) {
  border-radius: 12px;
  transform: scale(0.97);
}

.md-btn--sm:active:not(:disabled) {
  border-radius: 10px;
}

.md-btn--filled {
  background-color: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  font-weight: 600;
}

.md-btn--tonal {
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.md-btn--outlined {
  background-color: transparent;
  color: var(--md-sys-color-on-surface);
  border: 1px solid var(--md-sys-color-outline-variant);
}

.md-btn--outlined:hover:not(:disabled) {
  border-color: var(--md-sys-color-outline);
}

.md-btn--text {
  background-color: transparent;
  color: var(--md-sys-color-primary);
}

.md-btn--success {
  background-color: var(--md-sys-color-ok-solid);
  color: var(--md-sys-color-on-ok-solid);
  font-weight: 600;
}

.md-btn--danger {
  background-color: var(--md-sys-color-error);
  color: var(--md-sys-color-on-error);
  font-weight: 600;
}

.md-btn--danger-tonal {
  background-color: var(--md-sys-color-error-container);
  color: var(--md-sys-color-on-error-container);
}

.md-btn--warn-tonal {
  background-color: var(--md-sys-color-warn-container);
  color: var(--md-sys-color-on-warn-container);
}
</style>
