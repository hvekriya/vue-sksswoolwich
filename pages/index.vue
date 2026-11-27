<template>
  <main id="content" role="main" class="min-h-screen">
    <!-- Hero in critical path – sourced from cms_home/home.body (hero_section slice) -->
    <ImageSlider :fields="heroFields" />

    <!-- Below-the-fold content + data fetch in lazy chunk (Firebase, useCms, etc.) -->
    <LazyHomePageContent />
  </main>
</template>

<script setup lang="ts">
import { normalizeEmbeddableVideoUrl } from "~/lib/youtube";
import { normalizeOpeningTimes, type OpeningTimes } from "~/lib/opening-times";

const payloadState = useState<{
  fields?: { slices: any[] };
  upcomingEvents?: any[];
  recentUploads?: any[];
  liveStreamUrl?: string | null;
  openingTimes?: OpeningTimes | null;
} | null>("home-page-payload", () => null);

const cms = useCms();

// Ensure hero is sourced from cms_home/home.body[0].primary.image (hero_section slice)
const { data: homeDoc, refresh: refreshHomeDoc } = await useAsyncData(
  "home-hero",
  async () => {
    try {
      const doc = await cms.getHome().catch(() => null);
      if (!doc?.data?.body?.length) return null;

      const slices = doc.data.body ?? [];
      const rawLive =
        (doc.data as any)?.live_stream_url?.url ||
        (doc.data as any)?.live_stream_url ||
        "";
      const normalizedLive = normalizeEmbeddableVideoUrl(
        typeof rawLive === "string" ? rawLive : ""
      );

      return {
        slices,
        liveStreamUrl: normalizedLive.url || null,
        openingTimes: normalizeOpeningTimes(doc.data.opening_times),
      };
    } catch {
      return null;
    }
  }
);

// If SSR couldn't fetch (common if Firestore isn't available server-side), retry on client.
onMounted(async () => {
  if (!homeDoc.value) await refreshHomeDoc();
});

watch(
  homeDoc,
  (
    v: {
      slices: any[];
      liveStreamUrl: string | null;
      openingTimes: OpeningTimes | null;
    } | null
  ) => {
    if (!v) return;
    payloadState.value = {
      ...(payloadState.value ?? {}),
      fields: { slices: v.slices },
      liveStreamUrl: v.liveStreamUrl,
      openingTimes: v.openingTimes,
    };
  },
  { immediate: true }
);

const heroFields = computed(() => payloadState.value?.fields ?? { slices: [] });

useSeoMeta({
  title: "Home | Woolwich Temple",
  description:
    "Welcome to Shree Swaminarayan Mandir Woolwich. Join us for Live Darshan, events, and spiritual satsang.",
  ogImage:
    "https://firebasestorage.googleapis.com/v0/b/sksswoolwich.appspot.com/o/cms%2Fcms_home%2Fhome%2Fhero.png?alt=media&token=ca514112-1b6e-45fa-b55a-e55cfdec2c72",
});
</script>

<style scoped>
section {
  animation: fadeInUp 0.8s ease-out forwards;
}
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
