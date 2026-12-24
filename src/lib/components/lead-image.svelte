<script lang="ts">
  import { BLOG_URL } from '#lib/blog-metadata.js';

  let {
    filename,
    alt,
    hideImage = false
  }: {
    filename: string;
    alt?: string;
    hideImage?: boolean;
  } = $props();

  let src = $derived(`/img/${filename}`);
  let content = $derived(`${BLOG_URL}/img/${filename}`);
</script>

<svelte:head>
  <meta property="og:image" {content} />
  <meta property="twitter:image" {content} />
</svelte:head>

{#if !hideImage}
  <img {src} {alt} />
{/if}

<style lang="scss">
  img {
    margin-bottom: 0;
  }
</style>
