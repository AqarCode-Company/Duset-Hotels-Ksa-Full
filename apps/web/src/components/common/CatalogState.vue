<script setup lang="ts">
/**
 * Wraps anything rendered from API content and shows the honest state instead
 * of an empty page: loading skeleton, error with a retry, or the empty message.
 * The loaded content goes in the default slot.
 */
import { Inbox, RefreshCw } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import type { LoadStatus } from '@/features/catalog/catalog.store'

withDefaults(
  defineProps<{
    status: LoadStatus
    error?: string
    empty?: boolean
    /** Number of skeleton blocks to draw while loading. */
    skeleton?: number
    /** Empty-state wording when the default one does not fit (e.g. a missing room). */
    emptyMessage?: string
  }>(),
  { error: '', empty: false, skeleton: 4, emptyMessage: '' },
)

defineEmits<{ retry: [] }>()

const { t } = useI18n()
</script>

<template>
  <div>
    <div v-if="status === 'idle' || status === 'loading'" role="status" aria-live="polite">
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
        <div
          v-for="block in skeleton"
          :key="block"
          class="h-40 animate-pulse rounded-2xl border border-border/60 bg-secondary/40 sm:h-56"
        />
      </div>
      <span class="sr-only">{{ t('common.catalog.loading') }}</span>
    </div>

    <div
      v-else-if="status === 'error'"
      role="alert"
      class="rounded-2xl border border-dashed border-border bg-secondary/25 px-6 py-12 text-center sm:py-16"
    >
      <p class="font-display text-lg font-semibold tracking-[-0.02em]">
        {{ t('common.catalog.errorTitle') }}
      </p>
      <p class="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {{ t('common.catalog.errorBody') }}
      </p>
      <p v-if="error" class="mt-2 text-xs text-muted-foreground/70">{{ error }}</p>
      <button
        type="button"
        class="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-bold text-accent-foreground transition duration-300 hover:-translate-y-0.5 hover:shadow-float"
        @click="$emit('retry')"
      >
        <RefreshCw :size="15" /> {{ t('common.catalog.retry') }}
      </button>
    </div>

    <div
      v-else-if="empty"
      class="rounded-2xl border border-dashed border-border bg-secondary/25 px-6 py-12 text-center sm:py-16"
    >
      <slot name="empty">
        <Inbox :size="30" class="mx-auto text-muted-foreground" :stroke-width="1.5" />
        <p class="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
          {{ emptyMessage || t('common.catalog.empty') }}
        </p>
      </slot>
    </div>

    <slot v-else />
  </div>
</template>
