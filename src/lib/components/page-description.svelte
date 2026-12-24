<script lang="ts">
  let { description }: { description: string } = $props();
</script>

<svelte:head>
  <meta name="description" content={description} />
  <meta property="og:description" content={description} />
  <meta property="twitter:description" content={description} />
</svelte:head>
