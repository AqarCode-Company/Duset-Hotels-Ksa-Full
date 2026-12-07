<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpRight, ArrowRight } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import type { RoomCatalogItem } from '@duset/shared'
import { useLocalized } from '@/i18n/localized'
import AppChip from '@/components/common/AppChip.vue'

const props = defineProps<{ room: RoomCatalogItem }>()
const { t } = useI18n()
const { pick, pickList, pickOther } = useLocalized()

const name = computed(() => pick(props.room.nameEn, props.room.nameAr))
const otherName = computed(() => pickOther(props.room.nameEn, props.room.nameAr))
const tagline = computed(() => pick(props.room.taglineEn, props.room.taglineAr))
const description = computed(() => pick(props.room.descriptionEn, props.room.descriptionAr))
const tags = computed(() => pickList(props.room.tagsEn, props.room.tagsAr))
const features = computed(() => props.room.amenities.slice(0, 5))
</script>

<template>
  <article
    class="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card transition duration-500 ease-premium hover:-translate-y-1 hover:shadow-card-hover"
  >
    <RouterLink
      :to="`/rooms/${room.slug}`"
      class="relative block aspect-[1.35/1] overflow-hidden"
      :aria-label="t('rooms.room.viewAria', { name })"
    >
      <img
        :src="room.image"
        :alt="name"
        class="h-full w-full object-cover transition duration-700 ease-premium group-hover:scale-105"
        loading="lazy"
      />
      <span
        class="absolute left-4 top-4 rounded-full border border-white/30 bg-black/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur"
        >{{ tagline }}</span
      >
    </RouterLink>

    <div class="flex flex-1 flex-col p-5 sm:p-6">
      <p class="text-caption font-bold uppercase text-muted-foreground">{{ otherName }}</p>
      <h3 class="mt-1.5 font-display text-2xl font-semibold tracking-[-0.04em]">
        {{ name }}
      </h3>
      <p class="mt-3 text-sm leading-6 text-muted-foreground">{{ description }}</p>

      <ul class="mt-4 flex flex-wrap gap-1.5">
        <li v-for="tag in tags" :key="tag">
          <AppChip>{{ tag }}</AppChip>
        </li>
      </ul>

      <div class="mt-auto pt-5">
        <div class="flex items-center gap-3 border-t border-border pt-4 sm:gap-4">
          <img
            v-for="feature in features"
            :key="feature.slug"
            :src="feature.icon"
            :alt="pick(feature.nameEn, feature.nameAr)"
            :title="pick(feature.nameEn, feature.nameAr)"
            class="h-5 w-5 object-contain dark:invert opacity-80 lg:h-6 lg:w-6"
            loading="lazy"
          />
          <span
            class="ml-auto flex items-center gap-1 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground"
            :title="t('common.status.twentyFourSeven')"
            ><span class="h-2 w-2 rounded-full bg-accent" /> 24h</span
          >
        </div>

        <div class="mt-4 flex items-center gap-2">
        <RouterLink
          :to="{ path: '/booking', query: { room: room.id } }"
          class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-accent-foreground transition duration-300 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-float"
        >
          {{ t('common.actions.bookNow') }} <ArrowUpRight :size="15" class="icon-flip" />
        </RouterLink>
        <RouterLink
          :to="`/rooms/${room.slug}`"
          class="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border text-foreground transition hover:-translate-y-0.5 hover:border-accent/50 hover:text-accent"
          :aria-label="t('rooms.room.seeDetails', { name })"
        >
          <ArrowRight :size="17" class="icon-flip" />
        </RouterLink>
      </div>
      </div>
    </div>
  </article>
</template>
