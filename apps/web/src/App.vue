<script setup lang="ts">
import { computed, onErrorCaptured, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import ToastHost from '@/components/common/ToastHost.vue'
import { useI18n } from 'vue-i18n'
import router from '@/router'
import { ensureCatalogLoaded } from '@/features/catalog/catalog.store'
import { useAuth } from '@/features/auth/useAuth'

const hasError = ref(false)
const reloadPage = () => window.location.reload()
const { t, locale } = useI18n()
const route = useRoute()
const { isAuthenticated, refreshSession } = useAuth()

const isDashboard = computed(() => route.meta.layout === 'dashboard')

// Rooms, amenities, attractions and the gallery come from the API; one fetch
// per session serves every page, and each page shows its own loading/error state.
onMounted(() => {
  void ensureCatalogLoaded()
  // Checks the stored token once per load: an expired one signs the guest out
  // here instead of failing later inside a booking request.
  void refreshSession()
})

// A session that ends while the guest sits on a protected page (an expired
// token, or signing out) sends them home to sign in again.
watch(
  [isAuthenticated, () => route.meta.requiresAuth],
  ([signedIn, requiresAuth]) => {
    if (requiresAuth && !signedIn) {
      window.sessionStorage.setItem('duset-open-auth', '1')
      window.sessionStorage.setItem('duset-return-to', route.fullPath)
      void router.replace({ path: '/', query: { auth: 'required' } })
    }
  },
)

// Keep the tab title/description in sync when the language is toggled without a navigation.
watch(locale, () => {
  const key = String(route.meta.metaKey ?? 'home')
  document.title = t(`ui.meta.${key}.title`)
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', t(`ui.meta.${key}.description`))
})

onErrorCaptured((err) => {
  console.error('[app] captured error:', err)
  hasError.value = true
  return false
})
</script>

<template>
  <component :is="isDashboard ? DashboardLayout : DefaultLayout" v-if="!hasError">
    <RouterView />
  </component>
  <main v-else class="flex min-h-screen items-center justify-center bg-background px-6 text-center">
    <div>
      <p class="eyebrow">{{ t('ui.error.eyebrow') }}</p>
      <h1 class="display-title mt-4 text-h1" v-html="t('ui.error.title')" />
      <p class="mt-5 text-sm text-muted-foreground">
        {{ t('ui.error.copy') }}
      </p>
      <button
        class="mt-8 rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground"
        @click="reloadPage"
      >
        {{ t('ui.error.refresh') }}
      </button>
    </div>
  </main>
  <ToastHost />
</template>
