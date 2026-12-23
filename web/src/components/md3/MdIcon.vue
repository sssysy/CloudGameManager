<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: string
    filled?: boolean
    weight?: number
    size?: number
    spin?: boolean
  }>(),
  {
    filled: false,
    weight: 400,
    size: 20,
    spin: false,
  },
)

const styleObj = computed(() => ({
  '--icon-fill': props.filled ? 1 : 0,
  '--icon-wght': props.weight,
  '--icon-opsz': props.size,
  fontSize: `${props.size}px`,
  width: `${props.size}px`,
  height: `${props.size}px`,
}))
</script>

<template>
  <span
    class="material-symbols-rounded md-symbol shrink-0"
    :class="{ 'animate-spin': spin }"
    :style="styleObj"
    aria-hidden="true"
  >
    {{ name }}
  </span>
</template>
