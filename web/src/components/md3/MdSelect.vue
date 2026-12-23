<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import MdIcon from './MdIcon.vue'

export interface SelectOption {
  value: string
  label: string
  description?: string
  icon?: string
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    options: SelectOption[]
    placeholder?: string
    disabled?: boolean
    size?: 'sm' | 'md'
    pill?: boolean
  }>(),
  {
    placeholder: '请选择...',
    disabled: false,
    size: 'md',
    pill: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const open = ref(false)
const triggerRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const menuStyle = ref<Record<string, string>>({})

const selectedOption = computed(() =>
  props.options.find((opt) => opt.value === props.modelValue) ?? null,
)

function updatePosition() {
  if (!triggerRef.value) return
  const rect = triggerRef.value.getBoundingClientRect()
  const viewportH = window.innerHeight
  const viewportW = window.innerWidth
  const estimatedH = Math.min(props.options.length * 44 + 16, 280)
  const spaceBelow = viewportH - rect.bottom - 12
  const openUpward = spaceBelow < estimatedH && rect.top > estimatedH

  const width = Math.max(rect.width, 160)
  const left = Math.min(Math.max(8, rect.left), Math.max(8, viewportW - width - 8))

  if (openUpward) {
    menuStyle.value = {
      position: 'fixed',
      left: `${left}px`,
      bottom: `${viewportH - rect.top + 6}px`,
      width: `${width}px`,
      zIndex: '70',
    }
  } else {
    menuStyle.value = {
      position: 'fixed',
      left: `${left}px`,
      top: `${rect.bottom + 6}px`,
      width: `${width}px`,
      zIndex: '70',
    }
  }
}

function toggle() {
  if (props.disabled) return
  open.value = !open.value
}

function select(value: string) {
  emit('update:modelValue', value)
  open.value = false
}

function onDocumentClick(evt: MouseEvent) {
  if (!open.value) return
  const target = evt.target as Node
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) return
  open.value = false
}

function onKeydown(evt: KeyboardEvent) {
  if (evt.key === 'Escape' && open.value) {
    open.value = false
  }
}

function onViewportChange() {
  if (open.value) updatePosition()
}

watch(open, async (isOpen) => {
  if (isOpen) {
    await nextTick()
    updatePosition()
  }
})

onMounted(() => {
  document.addEventListener('mousedown', onDocumentClick)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', onViewportChange, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocumentClick)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, true)
})
</script>

<template>
  <button
    ref="triggerRef"
    type="button"
    role="combobox"
    :aria-expanded="open"
    :disabled="disabled"
    class="md-select-trigger md-state-layer flex w-full items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
    :class="[
      open ? 'is-open' : '',
      pill ? 'is-pill' : '',
      size === 'sm' ? 'h-9 px-3.5 text-xs' : 'h-10 px-3.5 text-xs',
    ]"
    @click="toggle"
  >
    <span class="flex items-center gap-2 min-w-0 truncate">
      <MdIcon
        v-if="selectedOption?.icon"
        :name="selectedOption.icon"
        :size="16"
        class="md-muted"
      />
      <span
        class="truncate"
        :class="selectedOption ? 'font-medium' : 'md-muted'"
      >
        {{ selectedOption ? selectedOption.label : placeholder }}
      </span>
    </span>
    <MdIcon
      name="expand_more"
      :size="18"
      class="md-select-arrow md-muted shrink-0"
      :class="open ? 'rotate-180' : ''"
    />
  </button>

  <Teleport to="body">
    <Transition name="md-select-pop">
      <div
        v-if="open"
        ref="menuRef"
        role="listbox"
        class="md-select-menu max-h-72 overflow-y-auto p-1.5 shadow-2xl"
        :style="menuStyle"
      >
        <button
          v-for="opt in options"
          :key="opt.value"
          type="button"
          role="option"
          :aria-selected="opt.value === modelValue"
          class="md-select-option md-state-layer flex w-full items-center justify-between gap-2.5 px-3 py-2 text-left text-xs cursor-pointer"
          :class="opt.value === modelValue ? 'is-selected' : ''"
          @click="select(opt.value)"
        >
          <span class="flex items-center gap-2 min-w-0">
            <MdIcon
              v-if="opt.icon"
              :name="opt.icon"
              :size="16"
              :filled="opt.value === modelValue"
            />
            <span class="min-w-0">
              <span class="block truncate" :class="opt.value === modelValue ? 'font-semibold' : 'font-medium'">
                {{ opt.label }}
              </span>
              <span v-if="opt.description" class="block truncate text-[11px] opacity-75">
                {{ opt.description }}
              </span>
            </span>
          </span>
          <MdIcon
            v-if="opt.value === modelValue"
            name="check"
            :size="16"
            :weight="600"
            class="shrink-0"
          />
        </button>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.md-select-trigger {
  background-color: var(--md-sys-control-bg);
  color: var(--md-sys-color-on-surface);
  border-radius: var(--md-sys-shape-corner-md);
  box-shadow: inset 0 0 0 1.5px transparent;
  transition:
    box-shadow var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects),
    background-color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects),
    border-radius var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-select-trigger:hover:not(.is-open):not(:disabled) {
  background-color: var(--md-sys-control-hover-bg);
}

.md-select-trigger.is-pill {
  border-radius: var(--md-sys-shape-corner-full);
}

.md-select-trigger.is-open,
.md-select-trigger:focus-visible {
  background-color: var(--md-sys-control-focus-bg);
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--md-sys-color-primary) 65%, transparent);
  outline: none;
}

.md-select-arrow {
  transition: transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-select-menu {
  background-color: color-mix(in srgb, var(--md-sys-color-acrylic-base) 68%, transparent);
  backdrop-filter: blur(30px) saturate(190%);
  -webkit-backdrop-filter: blur(30px) saturate(190%);
  box-shadow: var(--md-sys-acrylic-shadow);
  border-radius: 18px;
}

.md-select-option {
  border-radius: 12px;
  color: var(--md-sys-color-on-surface);
  transition:
    background-color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects),
    color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects);
}

.md-select-option.is-selected {
  background-color: color-mix(in srgb, var(--md-sys-color-primary) 16%, transparent);
  color: var(--md-sys-color-on-surface);
}

.md-select-pop-enter-active,
.md-select-pop-leave-active {
  transition:
    opacity var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-select-pop-enter-from,
.md-select-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.97);
}
</style>
