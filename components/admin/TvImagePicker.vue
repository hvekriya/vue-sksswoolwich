<template>
  <div class="space-y-3">
    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      class="hidden"
      @change="onFile"
    />
    <UButton
      block
      color="golden"
      variant="soft"
      label="Upload image"
      icon="i-heroicons-arrow-up-tray"
      class="rounded-2xl py-3 font-bold"
      :loading="uploading"
      @click="fileInput?.click()"
    />
    <UButton
      block
      color="gray"
      variant="soft"
      :label="libraryOpen ? 'Hide posters' : 'Select image'"
      icon="i-heroicons-photo"
      class="rounded-2xl py-3 font-bold"
      @click="libraryOpen = !libraryOpen"
    />

    <div
      v-if="url"
      class="overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50"
    >
      <div class="aspect-video bg-gray-100 dark:bg-gray-800">
        <img :src="url" alt="" class="h-full w-full object-contain" />
      </div>
      <div class="flex items-center justify-between gap-3 p-3">
        <span class="text-xs text-gray-500">Current image</span>
        <UButton
          variant="solid"
          color="red"
          icon="i-heroicons-trash"
          size="sm"
          label="Delete"
          @click="emit('update:url', '')"
        />
      </div>
    </div>
    <p v-else class="py-2 text-sm italic text-gray-500">No image yet. Upload or select one above.</p>

    <div v-if="libraryOpen" class="space-y-2">
      <p class="text-xs font-semibold text-gray-500">Posters already on the TV</p>
      <p v-if="libraryPending" class="text-sm text-gray-500">Loading posters…</p>
      <p v-else-if="!library.length" class="text-sm text-gray-500">No posters uploaded yet.</p>
      <div v-else class="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto">
        <button
          v-for="src in library"
          :key="src"
          type="button"
          class="overflow-hidden rounded-xl border bg-gray-100 dark:bg-gray-800"
          :class="src === url ? 'border-golden-500 ring-2 ring-golden-500' : 'border-gray-200 dark:border-gray-700'"
          @click="emit('update:url', src)"
        >
          <img :src="src" alt="" class="aspect-video w-full object-contain" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";

const props = defineProps<{
  url?: string;
  widgetId: string;
  folder: string;
}>();

const emit = defineEmits<{
  "update:url": [value: string];
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const uploading = ref(false);
const libraryOpen = ref(false);
const storage = useFirebaseStorage();

const { urls: slideshow, pending: slideshowPending } = useStorageFolderSlideUrls("slideshow/");
const { urls: pinned, pending: pinnedPending } = useStorageFolderSlideUrls("pinned-posters/");

const library = computed(() => [...new Set([...slideshow.value, ...pinned.value])]);
const libraryPending = computed(() => slideshowPending.value || pinnedPending.value);

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || !storage) return;
  uploading.value = true;
  try {
    const safeName = file.name.replace(/[^\w.-]+/g, "_");
    const fileRef = storageRef(storage, `${props.folder}/${props.widgetId}-${Date.now()}-${safeName}`);
    await uploadBytes(fileRef, file);
    emit("update:url", await getDownloadURL(fileRef));
  } finally {
    uploading.value = false;
  }
}
</script>
