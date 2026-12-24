<script lang="ts">
  import { getCorrectedPostDate } from '#lib/post-handlers.js';
  import dayjs from 'dayjs';

  let { date }: { date: Date | string } = $props();

  let content = $derived(dayjs(getCorrectedPostDate(date)).format());
</script>

<svelte:head>
  <meta property="og:publish_date" name="publish_date" {content} />
</svelte:head>
