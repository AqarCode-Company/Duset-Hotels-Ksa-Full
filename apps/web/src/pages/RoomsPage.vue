<script setup lang="ts">
import { computed } from 'vue'
import RoomCard from '@/features/rooms/components/RoomCard.vue'
import CatalogState from '@/components/common/CatalogState.vue'
import AppPageHeader from '@/components/common/AppPageHeader.vue'
import { useI18n } from 'vue-i18n'
import { useLocalized } from '@/i18n/localized'
import { catalog, loadAmenities, loadRooms } from '@/features/catalog/catalog.store'

const { t } = useI18n()
const { pick } = useLocalized()

const coreAmenities = computed(() => catalog.amenities.data.filter((amenity) => amenity.isCore))
</script>

<template>
  <main class="pb-24 pt-[68px] md:pt-[104px]">
    <AppPageHeader
      :eyebrow="t('rooms.pageEyebrow')"
      :title="t('rooms.pageTitle')"
      :description="t('rooms.pageSubline')"
    />

    <section class="container-shell pt-14">
      <CatalogState
        :status="catalog.rooms.status"
        :error="catalog.rooms.error"
        :empty="!catalog.rooms.data.length"
        @retry="loadRooms(true)"
      >
        <div class="grid gap-6 sm:grid-cols-2 xl:gap-8">
          <RoomCard v-for="room in catalog.rooms.data" :key="room.id" :room="room" />
        </div>
      </CatalogState>

      <div class="mt-16 rounded-2xl border border-border/70 bg-secondary/35 p-7 sm:p-10">
        <p class="eyebrow">{{ t('rooms.everyRoomIncludes') }}</p>
        <CatalogState
          class="mt-6 block"
          :status="catalog.amenities.status"
          :error="catalog.amenities.error"
          :empty="!coreAmenities.length"
          :skeleton="8"
          @retry="loadAmenities(true)"
        >
          <div class="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-8">
            <div
              v-for="feature in coreAmenities"
              :key="feature.slug"
              class="flex flex-col items-center gap-2 text-center"
            >
              <img
                :src="feature.icon"
                :alt="pick(feature.nameEn, feature.nameAr)"
                class="h-12 w-12 object-contain dark:invert"
                loading="lazy"
              />
              <span class="text-[11px] font-semibold leading-4 text-foreground/80">{{
                pick(feature.nameEn, feature.nameAr)
              }}</span>
            </div>
          </div>
        </CatalogState>
      </div>
    </section>
  </main>
</template>
