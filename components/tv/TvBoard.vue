<template>
  <div class="tv-stage relative h-full w-full overflow-hidden bg-gray-950">
    <div
      v-for="widget in placed"
      :key="widget.id"
      class="absolute overflow-hidden border border-white/10"
      :style="frameStyle(widget)"
    >
      <TvPosterSlideshow
        v-if="widget.type === 'slideshow'"
        folder="slideshow/"
        empty-label="Main slideshow"
      />
      <TvPosterSlideshow
        v-else-if="widget.type === 'pinned'"
        folder="pinned-posters/"
        empty-label="Pinned posters"
      />
      <div v-else-if="widget.type === 'announcements'" class="flex h-full flex-col bg-gray-950">
        <header class="shrink-0 px-[4cqw] pb-[1cqh] pt-[3cqh]">
          <h3 class="panel-title font-serif font-bold text-golden-500">Announcements</h3>
        </header>
        <div class="tv-announcements min-h-0 flex-1 px-[3cqw] pb-[2cqh]">
          <DisplayAnnouncements />
        </div>
      </div>
      <TvNiyams v-else-if="widget.type === 'niyams'" />
      <TvCountdown
        v-else-if="widget.type === 'countdown'"
        :title="widget.title"
        :subtitle="widget.subtitle"
        :target-at="widget.targetAt"
        :logo-url="widget.logoUrl"
      />
      <TvImage v-else-if="widget.type === 'image'" :src="widget.imageUrl" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { clampWidget, type TvWidget } from "~/lib/tv-board";

const props = defineProps<{
  widgets: TvWidget[];
}>();

const placed = computed(() =>
  [...props.widgets].map(clampWidget).sort((a, b) => a.z - b.z)
);

function frameStyle(widget: TvWidget) {
  return {
    left: `${widget.x}%`,
    top: `${widget.y}%`,
    width: `${widget.w}%`,
    height: `${widget.h}%`,
    zIndex: widget.z,
  };
}
</script>

<style scoped>
.tv-stage {
  container-type: size;
  font-size: clamp(0.9rem, 2.1cqh, 1.25rem);
}

.tv-stage :deep(.panel-title) {
  font-size: 1.35em;
  line-height: 1.2;
}

.tv-stage :deep(.item-title) {
  font-size: 1em;
  line-height: 1.3;
  font-weight: 700;
}

.tv-announcements {
  container-type: size;
}

.tv-announcements :deep(.announcement-body) {
  font-size: clamp(0.8rem, 3.1cqh, 1.15rem);
}
</style>
