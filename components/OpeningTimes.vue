<template>
  <div class="h-full">
    <UCard
      class="glass-effect border-golden-500/20 h-full flex flex-col"
      :ui="{
        body: { padding: 'p-0 overflow-hidden flex flex-col flex-1' },
        header: { base: 'bg-golden-500/5' },
      }"
    >
      <template #header>
        <div class="flex items-center space-x-2">
          <UIcon name="i-heroicons-clock" class="w-5 h-5 text-temple-red-500" />
          <h3 class="font-serif font-bold text-temple-red-500 dark:text-gray-400">
            Mandir Darshan Timings
          </h3>
        </div>
      </template>

      <div class="divide-y divide-gray-100 flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        <div v-for="(section, sIndex) in times.sections" :key="sIndex" class="p-6">
          <h4
            v-if="section.title"
            class="text-xs font-bold text-temple-gray-400 uppercase tracking-widest mb-4"
          >
            {{ section.title }}
          </h4>
          <div class="grid grid-cols-2 gap-x-8 gap-y-4">
            <div
              v-for="(time, tIndex) in section.timings"
              :key="tIndex"
              class="flex flex-col"
            >
              <span class="text-xs text-gray-400 font-medium tracking-wide">{{
                time.label
              }}</span>
              <span class="text-sm font-bold text-gray-400">{{ time.value }}</span>
            </div>
          </div>
        </div>
      </div>

      <template v-if="times.note" #footer>
        <div class="flex items-start space-x-2 text-xs text-gray-400 italic">
          <UIcon
            name="i-heroicons-information-circle"
            class="w-4 h-4 text-temple-red-500 flex-shrink-0"
          />
          <p>{{ times.note }}</p>
        </div>
      </template>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { DEFAULT_OPENING_TIMES, type OpeningTimes } from "~/lib/opening-times";

const props = defineProps<{
  /** Timings saved from the admin; falls back to the defaults when not set. */
  openingTimes?: OpeningTimes | null;
}>();

const times = computed(() => props.openingTimes ?? DEFAULT_OPENING_TIMES);
</script>
