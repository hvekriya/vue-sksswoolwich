<template>
  <div class="flex h-full w-full items-center justify-center overflow-hidden bg-gray-950">
    <img
      v-if="src"
      :src="src"
      alt=""
      class="h-full w-full object-contain"
    />
    <div v-else class="flex flex-col items-center justify-center gap-3 px-6 text-center">
      <img src="/img/WoolwichMandirLogo.png" alt="" class="w-24 opacity-30" />
      <p class="text-sm uppercase tracking-[0.2em] text-white/40">Add an image</p>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  src?: string;
}>();
</script>
