<script setup lang="ts">
import { computed, ref } from 'vue'
import { BadgeCheck, Moon, RotateCcw, Sun, UserRound, Languages } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useAuth } from '@/features/auth/useAuth'
import { useBookingStore } from '@/features/booking/booking.store'
import { useToast } from '@/composables/useToast'
import { setLocale, type SupportedLocale } from '@/i18n'
import { useTheme } from '@/composables/useTheme'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import AppToggle from '@/components/common/AppToggle.vue'

const { t, locale } = useI18n()
const { user, initials } = useAuth()
const { readPrefs, writePrefs, resetLocalData } = useBookingStore()
const { isDark, toggleTheme } = useTheme()
const toast = useToast()

const prefs = ref(readPrefs())
const resetOpen = ref(false)

const savePrefs = (patch: Partial<{ emailOffers: boolean; smsReminders: boolean }>) => {
  prefs.value = { ...prefs.value, ...patch }
  writePrefs(prefs.value)
}

const emailOffers = computed({
  get: () => prefs.value.emailOffers,
  set: (value: boolean) => savePrefs({ emailOffers: value }),
})
const smsReminders = computed({
  get: () => prefs.value.smsReminders,
  set: (value: boolean) => savePrefs({ smsReminders: value }),
})

const localeCode = computed(() => (locale.value === 'ar' ? 'ar-SA' : 'en-SA'))
const memberSince = computed(() => {
  if (!user.value?.memberSince) return '—'
  return new Intl.DateTimeFormat(localeCode.value, { month: 'long', year: 'numeric' }).format(
    new Date(user.value.memberSince),
  )
})

const toggleLanguage = () => {
  const next: SupportedLocale = locale.value === 'en' ? 'ar' : 'en'
  setLocale(next)
}

const resetData = () => {
  resetLocalData()
  // The toggles read from the ref, so they have to pick the defaults back up.
  prefs.value = readPrefs()
  resetOpen.value = false
  toast.success(t('dashboard.profile.resetToast'))
}
</script>

<template>
  <div>
    <p class="eyebrow">{{ t('dashboard.sidebar.profile') }}</p>
    <h1 class="display-title mt-2 text-h3">{{ t('dashboard.profile.title') }}</h1>
    <p class="mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">{{ t('dashboard.profile.subline') }}</p>

    <div class="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
      <!-- Personal information -->
      <section class="rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
        <div class="flex items-center gap-4 border-b border-border/70 pb-5">
          <span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent font-display text-xl font-black text-accent-foreground">
            {{ initials }}
          </span>
          <div>
            <p class="font-display text-lg font-semibold tracking-[-0.03em]">{{ user?.name }}</p>
            <p class="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
              <BadgeCheck :size="12" class="text-accent" /> {{ t('dashboard.profile.memberSince') }} {{ memberSince }}
            </p>
          </div>
        </div>
        <h2 class="mt-5 flex items-center gap-2 text-caption font-bold uppercase tracking-[0.18em] text-muted-foreground">
          <UserRound :size="14" class="text-accent" /> {{ t('dashboard.profile.personalInfo') }}
        </h2>
        <div class="mt-4 grid gap-4">
          <div>
            <label for="profile-name" class="text-caption font-bold uppercase text-muted-foreground">{{ t('dashboard.profile.name') }}</label>
            <input id="profile-name" :value="user?.name ?? ''" type="text" class="app-field mt-1.5" readonly disabled />
          </div>
          <div>
            <label for="profile-email" class="text-caption font-bold uppercase text-muted-foreground">{{ t('dashboard.profile.email') }}</label>
            <input id="profile-email" :value="user?.email ?? ''" type="email" class="app-field mt-1.5" dir="ltr" readonly disabled />
          </div>
          <div>
            <label for="profile-phone" class="text-caption font-bold uppercase text-muted-foreground">{{ t('dashboard.profile.phone') }}</label>
            <input id="profile-phone" :value="user?.phone ?? ''" type="tel" class="app-field mt-1.5" dir="ltr" readonly disabled />
          </div>
          <p class="text-[11px] leading-4 text-muted-foreground">{{ t('dashboard.profile.readOnlyNote') }}</p>
        </div>
      </section>

      <div class="space-y-6">
        <!-- Preferences -->
        <section class="rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
          <h2 class="text-caption font-bold uppercase tracking-[0.18em] text-muted-foreground">{{ t('dashboard.profile.preferences') }}</h2>
          <div class="mt-4 divide-y divide-border/70">
            <AppToggle
              class="py-4"
              v-model="emailOffers"
              :label="t('dashboard.profile.emailOffers')"
              :description="t('dashboard.profile.emailOffersSub')"
            />
            <AppToggle
              class="py-4"
              v-model="smsReminders"
              :label="t('dashboard.profile.smsReminders')"
              :description="t('dashboard.profile.smsRemindersSub')"
            />
          </div>
        </section>

        <!-- Appearance + language -->
        <section class="rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
          <h2 class="text-caption font-bold uppercase tracking-[0.18em] text-muted-foreground">{{ t('dashboard.profile.appearance') }}</h2>
          <div class="mt-4 flex flex-wrap gap-3">
            <button class="flex h-12 items-center gap-2 rounded-2xl border border-border px-5 text-xs font-bold text-foreground/80 transition hover:border-accent/60 hover:text-accent" @click="toggleTheme">
              <Sun v-if="isDark" :size="16" /><Moon v-else :size="16" />
              {{ isDark ? t('nav.switchToLight') : t('nav.switchToDark') }}
            </button>
            <button class="flex h-12 items-center gap-2 rounded-2xl border border-border px-5 text-xs font-bold text-foreground/80 transition hover:border-accent/60 hover:text-accent" @click="toggleLanguage">
              <Languages :size="16" />
              {{ locale === 'en' ? 'التبديل إلى العربية' : 'Switch to English' }}
            </button>
          </div>
        </section>

        <!-- Danger zone -->
        <section class="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-5 sm:p-6">
          <h2 class="text-caption font-bold uppercase tracking-[0.18em] text-rose-500/90">{{ t('dashboard.profile.dangerZone') }}</h2>
          <p class="mt-2 text-sm font-bold">{{ t('dashboard.profile.resetLocalData') }}</p>
          <p class="mt-1 text-[11px] leading-4 text-muted-foreground">{{ t('dashboard.profile.resetLocalDataSub') }}</p>
          <button class="mt-4 flex h-12 items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-5 text-xs font-bold uppercase tracking-[0.12em] text-rose-500 transition hover:-translate-y-0.5 hover:bg-rose-500/20" @click="resetOpen = true">
            <RotateCcw :size="16" /> {{ t('dashboard.profile.resetLocalData') }}
          </button>
        </section>
      </div>
    </div>

    <ConfirmModal
      :open="resetOpen"
      :title="t('dashboard.profile.resetConfirmTitle')"
      :body="t('dashboard.profile.resetConfirmBody')"
      :confirm-label="t('dashboard.profile.resetConfirmLabel')"
      :cancel-label="t('dashboard.profile.resetKeep')"
      @confirm="resetData"
      @cancel="resetOpen = false"
    />
  </div>
</template>

<style scoped>
.h-13 {
  height: 3.25rem;
}
</style>
