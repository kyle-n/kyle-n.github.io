<script lang="ts">
  import { getCorrectedPostDate } from '#lib/post-handlers.js';
  import dayjs from 'dayjs';

  let { date }: { date: Date | string } = $props();

  let formattedPostDate = $derived(
    dayjs(getCorrectedPostDate(date)).format('MMMM D, YYYY')
  );
</script>

<div class="formatted-post-date">{formattedPostDate}</div>

<style>
  div {
    color: #666;
  }
</style>
