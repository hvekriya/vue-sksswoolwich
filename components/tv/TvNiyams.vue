<template>
  <div class="flex h-full w-full flex-col overflow-hidden bg-gray-950 text-white">
    <header class="shrink-0 px-[4.5%] pb-[1cqh] pt-[3cqh]">
      <h3 class="panel-title flex items-center gap-[0.45em] font-serif font-bold text-golden-500">
        <span class="live-dot" aria-hidden="true" />
        Bhaktiras Niyams
      </h3>
      <p class="board-note mt-[0.35em] text-white/55">
        Live from Bhaktiras app
      </p>
    </header>
    <div class="niyam-board flex min-h-0 flex-1 flex-col">

    <div v-if="pending && !rows.length" class="flex flex-1 items-center justify-center">
      <p class="board-note text-white/50">Loading niyams…</p>
    </div>
    <div v-else-if="error && !rows.length" class="flex flex-1 items-center justify-center px-6 text-center">
      <p class="board-note text-white/60">Niyams could not be loaded.</p>
    </div>
    <ul v-else class="flex min-h-0 flex-1 flex-col gap-[1.6cqh] px-[4.5%] py-[2cqh]">
      <li v-for="row in rows" :key="row.id" class="flex min-h-0 flex-1 flex-col justify-evenly">
        <p class="item-title niyam-title truncate font-serif font-bold">{{ row.title }}</p>
        <div class="flex items-end justify-between gap-[3cqw]">
          <p class="niyam-count min-w-0 font-serif font-bold tabular-nums text-golden-400">
            {{ formatNiyamCount(row.approvedTotal) }}
            <span class="niyam-target block font-sans font-medium text-white/45">
              of {{ formatNiyamTarget(row.target) }}
            </span>
          </p>
          <p class="niyam-next shrink-0 text-right text-white/70">
            {{ milestone(row).title }}
            <span
              v-if="milestone(row).remainingLabel"
              class="niyam-remaining block font-serif font-bold tabular-nums text-white"
            >
              {{ milestone(row).remainingLabel }}
            </span>
          </p>
        </div>
        <div class="niyam-bar overflow-hidden rounded-full bg-white/10">
          <div
            class="h-full rounded-full bg-gradient-to-r from-golden-500 to-golden-300"
            :style="{ width: `${progress(row)}%` }"
          />
        </div>
      </li>
    </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  formatNiyamCount,
  formatNiyamTarget,
  nextNiyamMilestone,
  type NiyamRow,
} from "~/composables/useBhaktirasNiyams";

const { rows, pending, error } = useBhaktirasNiyams();

function milestone(row: NiyamRow) {
  return nextNiyamMilestone(row.approvedTotal, row.target);
}

function progress(row: NiyamRow) {
  if (!row.target) return 0;
  return Math.max(0, Math.min(100, (row.approvedTotal / row.target) * 100));
}
</script>

<style scoped>
.niyam-board {
  container-type: size;
}

.live-dot {
  width: 0.42em;
  height: 0.42em;
  flex-shrink: 0;
  border-radius: 999px;
  background: #34d399;
  box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.7);
  animation: live-pulse 1.8s ease-out infinite;
}

.board-note,
.niyam-target,
.niyam-next {
  font-size: 0.8rem;
  font-size: clamp(0.72rem, 2.4cqh, 1.15rem);
  line-height: 1.2;
}

.niyam-target {
  margin-top: 0.55em;
}

.niyam-remaining {
  margin-top: 0.55em;
  font-size: 0.95rem;
  font-size: clamp(0.85rem, 3.1cqh, 1.45rem);
  line-height: 1.05;
}

.niyam-count {
  font-size: 1.15rem;
  font-size: clamp(1.05rem, 4.4cqh, 2.15rem);
  line-height: 1.05;
}

.niyam-bar {
  height: 1.15cqh;
  min-height: 6px;
}

@keyframes live-pulse {
  70% {
    box-shadow: 0 0 0 0.45em rgba(52, 211, 153, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(52, 211, 153, 0);
  }
}
</style>
