<script setup lang="ts">
import MdIcon from './MdIcon.vue'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    label?: string
    description?: string
    disabled?: boolean
  }>(),
  {
    label: '',
    description: '',
    disabled: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

function toggle() {
  if (props.disabled) return
  emit('update:modelValue', !props.modelValue)
}
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :disabled="disabled"
    class="md-switch-wrapper group inline-flex items-center justify-between gap-3 text-left cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
    @click="toggle"
  >
    <div v-if="label || description" class="min-w-0">
      <div v-if="label" class="text-xs font-medium" style="color: var(--md-sys-color-on-surface)">
        {{ label }}
      </div>
      <div v-if="description" class="mt-0.5 text-[11px] md-muted">
        {{ description }}
      </div>
    </div>

    <span class="md-switch-track shrink-0" :class="{ 'is-checked': modelValue }">
      <span class="md-switch-thumb">
        <MdIcon
          v-if="modelValue"
          name="check"
          :size="15"
          :weight="650"
          class="md-switch-icon"
        />
      </span>
    </span>
  </button>
</template>

<style scoped>
.md-switch-track {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 50px;
  height: 30px;
  padding: 2px;
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-control-bg);
  border: 1.5px solid color-mix(in srgb, var(--md-sys-color-outline) 55%, transparent);
  transition:
    background-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    border-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects);
}

.md-switch-track.is-checked {
  background-color: var(--md-sys-color-primary);
  border-color: var(--md-sys-color-primary);
}

.md-switch-thumb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-outline);
  color: var(--md-sys-color-on-primary-container);
  transform: translateX(4px);
  transition:
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    width var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    height var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    background-color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects);
}

.md-switch-track.is-checked .md-switch-thumb {
  width: 22px;
  height: 22px;
  background-color: var(--md-sys-color-on-primary);
  color: var(--md-sys-color-primary);
  transform: translateX(20px);
}

.md-switch-wrapper:active:not(:disabled) .md-switch-thumb {
  width: 24px;
  height: 24px;
}

.md-switch-wrapper:active:not(:disabled) .md-switch-track.is-checked .md-switch-thumb {
  transform: translateX(19px);
}
</style>
