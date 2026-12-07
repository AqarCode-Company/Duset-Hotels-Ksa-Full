<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useLocalized } from '@/i18n/localized'
import { catalog } from '@/features/catalog/catalog.store'

withDefaults(defineProps<{ limit?: number }>(), { limit: 9 })
const { t } = useI18n()
const { pick } = useLocalized()

const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  if (!target.dataset.fallbackApplied) {
    target.dataset.fallbackApplied = 'true'
    target.src = '/images/uploads/538/3203_458duset_hotel_suites__43_.webp'
  }
}
</script>

<template>
  <div class="grid grid-cols-3 gap-3 sm:gap-5">
    <component
      :is="attraction.mapsUrl ? 'a' : 'div'"
      v-for="attraction in catalog.attractions.data.slice(0, limit)"
      :key="attraction.slug"
      v-bind="
        attraction.mapsUrl
          ? { href: attraction.mapsUrl, target: '_blank', rel: 'noopener noreferrer' }
          : {}
      "
      class="group relative overflow-hidden rounded-2xl border border-border/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      :aria-label="
        attraction.mapsUrl
          ? t('attractions.openInMaps', { name: pick(attraction.nameEn, attraction.nameAr) })
          : pick(attraction.nameEn, attraction.nameAr)
      "
    >
      <img
        :src="attraction.image"
        :alt="pick(attraction.nameEn, attraction.nameAr)"
        class="aspect-[4/5] w-full object-cover transition duration-700 ease-premium group-hover:scale-105"
        loading="lazy"
        @error="handleImageError"
      />
      <div
        class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"
        aria-hidden="true"
      />
      <div class="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-2 p-3 sm:p-4">
        <span class="font-display text-[10px] font-semibold leading-tight text-white sm:text-xs lg:text-sm">{{
          pick(attraction.nameEn, attraction.nameAr)
        }}</span>
        <ArrowUpRight
          v-if="attraction.mapsUrl"
          :size="16"
          class="icon-flip shrink-0 text-white/70 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
        />
      </div>
    </component>
  </div>
</template>
