<template>
  <AdminLayout>
    <div class="max-w-3xl space-y-8">
      <div class="flex items-center gap-4">
        <UButton
          to="/admin/cms"
          variant="ghost"
          color="gray"
          icon="i-heroicons-arrow-left"
          class="rounded-full"
        />
        <div>
          <h1 class="text-2xl font-serif font-bold text-gray-900 dark:text-white">
            Home Page
          </h1>
          <p class="text-sm text-gray-500">Hero, alert, live stream and Darshan timings. Changes appear on the homepage.</p>
        </div>
      </div>

      <UCard v-if="loading" class="rounded-2xl">
        <div class="flex items-center justify-center py-12">
          <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 animate-spin text-golden-500" />
        </div>
      </UCard>

      <UCard v-else class="rounded-2xl">
        <form class="space-y-6" @submit.prevent="save">
          <UFormGroup label="Hero image">
            <AdminCmsImageUpload
              v-model="form.hero_image_url"
              storage-folder="cms_home"
              storage-doc-id="home"
              field-name="hero"
            />
          </UFormGroup>
          <UFormGroup label="Hero image alt text">
            <UInput v-model="form.hero_image_alt" placeholder="Alt text for hero image" size="lg" class="rounded-xl" />
          </UFormGroup>

          <UFormGroup label="Hero title">
            <AdminRichTextEditor
              v-model="form.hero_title"
              placeholder="Main heading on the hero"
            />
          </UFormGroup>
          <UFormGroup label="Hero description">
            <AdminRichTextEditor
              v-model="form.hero_description"
              placeholder="Short text under the hero"
            />
          </UFormGroup>

          <UFormGroup label="Alert message (optional)">
            <AdminRichTextEditor
              v-model="form.alert_message"
              placeholder="Site-wide alert shown above content. Leave empty to hide."
            />
          </UFormGroup>

          <UFormGroup label="Live stream URL (optional)">
            <UInput
              v-model="form.live_stream_url"
              placeholder="https://youtube.com/..."
              size="lg"
              class="rounded-xl"
            />
            <template #hint>
              Shown on the homepage when provided.
            </template>
          </UFormGroup>

          <div class="pt-6 border-t border-gray-200 dark:border-gray-800 space-y-6">
            <div>
              <h2 class="text-lg font-serif font-bold text-gray-900 dark:text-white">
                Mandir Darshan Timings
              </h2>
              <p class="text-sm text-gray-500">
                Shown in the timings card on the homepage. Rows left blank are removed when you save.
              </p>
            </div>

            <div
              v-for="(section, sIndex) in openingTimes.sections"
              :key="sIndex"
              class="rounded-2xl border border-gray-200 dark:border-gray-800 p-4 space-y-4"
            >
              <UFormGroup label="Section heading">
                <UInput
                  v-model="section.title"
                  placeholder="e.g. Weekdays (Mon-Fri)"
                  size="lg"
                  class="rounded-xl"
                />
              </UFormGroup>

              <div class="space-y-2">
                <div
                  class="hidden sm:grid grid-cols-[1fr_1fr_auto] gap-2 text-xs font-medium text-gray-500 px-1"
                >
                  <span>Name</span>
                  <span>Time</span>
                  <span class="w-[7.5rem]" />
                </div>
                <div
                  v-for="(row, rIndex) in section.timings"
                  :key="rIndex"
                  class="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center"
                >
                  <UInput
                    v-model="row.label"
                    placeholder="e.g. Morning Darshan"
                    :aria-label="`${section.title || 'Section'} row ${rIndex + 1} name`"
                  />
                  <UInput
                    v-model="row.value"
                    placeholder="e.g. 7:00 AM - 10:30 AM"
                    :aria-label="`${section.title || 'Section'} row ${rIndex + 1} time`"
                  />
                  <div class="flex gap-1 justify-end">
                    <UButton
                      icon="i-heroicons-arrow-up"
                      color="gray"
                      variant="ghost"
                      size="sm"
                      :disabled="rIndex === 0"
                      aria-label="Move up"
                      @click="moveRow(section.timings, rIndex, -1)"
                    />
                    <UButton
                      icon="i-heroicons-arrow-down"
                      color="gray"
                      variant="ghost"
                      size="sm"
                      :disabled="rIndex === section.timings.length - 1"
                      aria-label="Move down"
                      @click="moveRow(section.timings, rIndex, 1)"
                    />
                    <UButton
                      icon="i-heroicons-trash"
                      color="red"
                      variant="ghost"
                      size="sm"
                      aria-label="Remove timing"
                      @click="section.timings.splice(rIndex, 1)"
                    />
                  </div>
                </div>
              </div>

              <UButton
                icon="i-heroicons-plus"
                color="gray"
                variant="soft"
                size="sm"
                class="rounded-full"
                @click="section.timings.push({ label: '', value: '' })"
              >
                Add timing
              </UButton>
            </div>

            <UFormGroup label="Note under the timings (optional)">
              <UInput
                v-model="openingTimes.note"
                placeholder="e.g. On festival/bank holidays times may vary."
                size="lg"
                class="rounded-xl"
              />
            </UFormGroup>

            <UButton
              color="gray"
              variant="link"
              size="sm"
              :padded="false"
              icon="i-heroicons-arrow-uturn-left"
              @click="resetOpeningTimes"
            >
              Reset timings to the original defaults
            </UButton>
          </div>

          <div class="flex gap-4 pt-4">
            <UButton
              type="submit"
              color="golden"
              size="lg"
              :loading="saving"
              class="rounded-full"
            >
              Save Changes
            </UButton>
            <UButton to="/admin/cms" variant="ghost" color="gray" class="rounded-full">
              Cancel
            </UButton>
          </div>
        </form>
      </UCard>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import type { HomeDataFlat } from '~/lib/cms-flatten'
import { homeDataToFlat } from '~/lib/cms-flatten'
import { htmlToBlocks } from '~/lib/cms-normalize'
import { normalizeEmbeddableVideoUrl } from '~/lib/youtube'
import {
  DEFAULT_OPENING_TIMES,
  cloneOpeningTimes,
  normalizeOpeningTimes,
  type OpeningTime,
  type OpeningTimes,
} from '~/lib/opening-times'

definePageMeta({ middleware: 'auth', layout: 'admin' })

const toast = useToast()
const cms = useCms()
const cmsAdmin = useCmsAdmin()

const form = reactive<HomeDataFlat>({
  hero_image_url: '',
  hero_image_alt: '',
  hero_title: '',
  hero_description: '',
  alert_message: '',
  live_stream_url: '',
})

const openingTimes = reactive<OpeningTimes>(cloneOpeningTimes(DEFAULT_OPENING_TIMES))

function setOpeningTimes(value: OpeningTimes) {
  const copy = cloneOpeningTimes(value)
  openingTimes.sections = copy.sections
  openingTimes.note = copy.note
}

function resetOpeningTimes() {
  setOpeningTimes(DEFAULT_OPENING_TIMES)
}

function moveRow(rows: OpeningTime[], index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= rows.length) return
  const [row] = rows.splice(index, 1)
  rows.splice(target, 0, row)
}

const loading = ref(true)
const saving = ref(false)

async function load() {
  loading.value = true
  try {
    const doc = await cms.getHome()
    const savedTimes = normalizeOpeningTimes(doc?.data?.opening_times)
    if (savedTimes) setOpeningTimes(savedTimes)
    if (doc?.data) {
      const flat = homeDataToFlat(doc.data as import('~/types/cms').HomeData)
      form.hero_image_url = flat.hero_image_url
      form.hero_image_alt = flat.hero_image_alt
      form.hero_title = flat.hero_title
      form.hero_description = flat.hero_description
      form.alert_message = flat.alert_message
      form.live_stream_url = flat.live_stream_url
    }
  } finally {
    loading.value = false
  }
}

function buildBody(): import('~/types/cms').HomeSlice[] {
  const body: import('~/types/cms').HomeSlice[] = []

  body.push({
    slice_type: 'hero_section',
    primary: {
      image: {
        url: form.hero_image_url || '',
        // Firestore does not allow `undefined` values
        alt: form.hero_image_alt || '',
      },
      title: htmlToBlocks(form.hero_title),
      description: htmlToBlocks(form.hero_description),
    },
  })

  if (form.alert_message?.trim()) {
    body.push({
      slice_type: 'alert',
      slice_label: 'alert',
      primary: {
        alert_message: htmlToBlocks(form.alert_message),
      },
    })
  }

  if (form.live_stream_url?.trim()) {
    body.push({
      slice_type: 'video',
      primary: {
        live_stream_enabled: true,
        live_stream_link: { url: form.live_stream_url.trim() },
      },
    })
  }

  return body
}

async function save() {
  saving.value = true
  try {
    const normalizedLive = normalizeEmbeddableVideoUrl(form.live_stream_url || '')
    if ((form.live_stream_url || '').trim() && normalizedLive.error) {
      throw new Error(normalizedLive.error)
    }
    const cleanTimes = normalizeOpeningTimes(openingTimes)
    if (!cleanTimes) {
      throw new Error('Add at least one Darshan timing before saving')
    }

    // Update the form value so the CMS stores the embeddable version
    form.live_stream_url = normalizedLive.url

    const body = buildBody()
    await cmsAdmin.saveHome({
      body,
      // Store empty string to hide live stream (Firestore rejects `undefined`)
      live_stream_url: (normalizedLive.url || '').trim(),
      opening_times: cleanTimes,
    })
    setOpeningTimes(cleanTimes)
    toast.add({ title: 'Home page saved', color: 'green' })
  } catch (e: any) {
    toast.add({ title: e?.message || 'Failed to save', color: 'red' })
  } finally {
    saving.value = false
  }
}

onMounted(load)

useHead({ title: 'Home Page | CMS | Admin' })
</script>
