<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import MdIcon from './MdIcon.vue'

export interface SegmentedOption {
  value: string
  label: string
  icon?: string
  badge?: string | number
}

const props = withDefaults(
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

const groupRef = ref<HTMLElement | null>(null)
const btnEls = new Map<string, HTMLElement>()
let resizeObserver: ResizeObserver | null = null

const indicator = reactive({
  x: 0,
  width: 0,
  height: 0,
  visible: false,
  animated: false,
})

function setBtnRef(val: string, el: unknown) {
  if (el instanceof HTMLElement) {
    btnEls.set(val, el)
  } else {
    btnEls.delete(val)
  }
}

function measure() {
  if (!groupRef.value) return
  const activeBtn = btnEls.get(props.modelValue)
  if (!activeBtn) return
  const groupRect = groupRef.value.getBoundingClientRect()
  const btnRect = activeBtn.getBoundingClientRect()
  if (btnRect.width > 0) {
    indicator.x = btnRect.left - groupRect.left
    indicator.width = btnRect.width
    indicator.height = btnRect.height
    indicator.visible = true
    if (!indicator.animated) {
      requestAnimationFrame(() => {
        indicator.animated = true
      })
    }
  }
}

watch(
  () => [props.modelValue, props.options],
  () => nextTick(measure),
  { deep: true },
)

onMounted(() => {
  nextTick(measure)
  resizeObserver = new ResizeObserver(measure)
  if (groupRef.value) resizeObserver.observe(groupRef.value)
})

onBeforeUnmount(() => {
  if (resizeObserver) resizeObserver.disconnect()
})
</script>

<template>
  <div
    ref="groupRef"
    class="md-seg-track relative inline-flex items-center p-1"
    :class="fullWidth ? 'w-full' : ''"
    role="radiogroup"
  >
    <div
      v-if="indicator.visible"
      aria-hidden="true"
      class="md-seg-indicator pointer-events-none absolute top-1 left-0 z-0 rounded-full"
      :class="{ 'is-animated': indicator.animated }"
      :style="{
        transform: `translate3d(${indicator.x}px, 0, 0)`,
        width: `${indicator.width}px`,
        height: `${indicator.height}px`,
      }"
    />

    <button
      v-for="opt in options"
      :key="opt.value"
      :ref="(el) => setBtnRef(opt.value, el)"
      type="button"
      role="radio"
      :aria-checked="modelValue === opt.value"
      class="md-seg-btn relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap cursor-pointer"
      :class="[
        fullWidth ? 'flex-1' : '',
        size === 'sm' ? 'h-7 px-3 text-xs' : 'h-8 px-4 text-xs',
        modelValue === opt.value ? 'is-selected' : '',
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
.md-seg-track {
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-control-bg);
}

.md-seg-indicator {
  background-color: var(--md-sys-control-selected-pill);
  box-shadow: var(--md-sys-control-selected-shadow);
  will-change: transform, width;
}

.md-seg-indicator.is-animated {
  transition:
    transform var(--md-sys-motion-spring-expressive-spatial-duration) var(--md-sys-motion-spring-expressive-spatial),
    width var(--md-sys-motion-spring-expressive-spatial-duration) var(--md-sys-motion-spring-expressive-spatial),
    background-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects);
}

.md-seg-btn {
  color: var(--md-sys-color-on-surface-variant);
  transition:
    color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-seg-btn.is-selected {
  color: var(--md-sys-color-on-surface);
  font-weight: 600;
}

.md-seg-btn:active {
  transform: scale(0.97);
}
</style>
