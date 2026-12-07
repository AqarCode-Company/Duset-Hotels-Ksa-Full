<script setup lang="ts">
import { Waves, ArrowRight } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import AppPageHeader from '@/components/common/AppPageHeader.vue'
import CatalogState from '@/components/common/CatalogState.vue'
import { useLocalized } from '@/i18n/localized'
import { catalog, loadAmenities } from '@/features/catalog/catalog.store'

const { t } = useI18n()
const { pick } = useLocalized()
</script>

<template>
  <main class="pb-24 pt-[68px] md:pt-[104px]">
    <AppPageHeader
      :eyebrow="t('amenities.eyebrow')"
      :title="t('amenities.title')"
      :description="t('amenities.subline')"
    />

    <section class="container-shell pt-14">
      <CatalogState
        :status="catalog.amenities.status"
        :error="catalog.amenities.error"
        :empty="!catalog.amenities.data.length"
        :skeleton="8"
        @retry="loadAmenities(true)"
      >
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
          <div
            v-for="amenity in catalog.amenities.data"
            :key="amenity.slug"
            class="group flex flex-col items-center gap-4 rounded-2xl border border-border/70 bg-card p-7 text-center transition duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-card"
          >
            <span
              class="flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary/60 transition duration-300 group-hover:scale-105"
            >
              <img
                :src="amenity.icon"
                :alt="pick(amenity.nameEn, amenity.nameAr)"
                class="h-12 w-12 object-contain dark:invert"
                loading="lazy"
              />
            </span>
            <p class="text-sm font-bold text-foreground/85">{{ pick(amenity.nameEn, amenity.nameAr) }}</p>
          </div>
          <RouterLink
            to="/rooms"
            class="group flex flex-col items-center justify-center gap-3 rounded-2xl bg-accent p-7 text-center text-accent-foreground transition duration-300 hover:-translate-y-1 hover:shadow-card"
          >
            <span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-foreground/10 transition duration-300 group-hover:scale-105">
              <Waves :size="36" :stroke-width="1.6" />
            </span>
            <p class="font-display text-lg font-semibold leading-snug tracking-[-0.02em]">
              {{ t('amenities.pools.title') }}
            </p>
            <p class="text-xs font-semibold leading-5 text-accent-foreground/85">
              {{ t('amenities.pools.body') }}
            </p>
            <span class="mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em]">
              {{ t('amenities.pools.cta') }} <ArrowRight :size="12" class="icon-flip" />
            </span>
          </RouterLink>
        </div>
      </CatalogState>
    </section>
  </main>
</template>
