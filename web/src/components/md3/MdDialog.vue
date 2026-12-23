<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import MdIcon from './MdIcon.vue'
import MdButton from './MdButton.vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    subtitle?: string
    icon?: string
    maxWidthClass?: string
    danger?: boolean
    closeable?: boolean
  }>(),
  {
    subtitle: '',
    icon: undefined,
    maxWidthClass: 'max-w-lg',
    danger: false,
    closeable: true,
  },
)

const emit = defineEmits<{
  (e: 'close'): void
}>()

function handleBackdropClick() {
  if (props.closeable) emit('close')
}

function handleKeydown(evt: KeyboardEvent) {
  if (evt.key === 'Escape' && props.open && props.closeable) {
    emit('close')
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="md-dialog">
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        style="background-color: color-mix(in srgb, var(--md-sys-color-scrim) 34%, transparent); backdrop-filter: blur(6px)"
        @click.self="handleBackdropClick"
      >
        <div
          class="md-dialog-panel w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          :class="maxWidthClass"
          style="
            background-color: color-mix(in srgb, var(--md-sys-color-acrylic-base) 64%, transparent);
            backdrop-filter: blur(32px) saturate(190%);
            -webkit-backdrop-filter: blur(32px) saturate(190%);
            box-shadow: var(--md-sys-acrylic-shadow);
            border-radius: var(--md-sys-shape-corner-2xl);
          "
        >
          <!-- Header -->
          <div class="flex items-start justify-between gap-3 px-6 pt-6 pb-3">
            <div class="flex items-start gap-3 min-w-0">
              <div
                v-if="icon"
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                :style="{
                  backgroundColor: danger
                    ? 'var(--md-sys-color-error-container)'
                    : 'var(--md-sys-color-secondary-container)',
                  color: danger
                    ? 'var(--md-sys-color-on-error-container)'
                    : 'var(--md-sys-color-on-secondary-container)',
                }"
              >
                <MdIcon :name="icon" :size="20" filled />
              </div>
              <div class="min-w-0">
                <h3
                  class="text-base font-semibold tracking-tight"
                  :style="{ color: danger ? 'var(--md-sys-color-error)' : 'var(--md-sys-color-on-surface)' }"
                >
                  {{ title }}
                </h3>
                <p v-if="subtitle" class="mt-0.5 text-xs md-muted">{{ subtitle }}</p>
              </div>
            </div>
            <MdButton
              v-if="closeable"
              variant="text"
              size="sm"
              icon="close"
              icon-only
              aria-label="关闭弹窗"
              @click="emit('close')"
            />
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto px-6 py-2 space-y-4">
            <slot />
          </div>

          <!-- Actions -->
          <div v-if="$slots.actions" class="flex items-center justify-end gap-2 px-6 pt-4 pb-6">
            <slot name="actions" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
