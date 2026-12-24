<script lang="ts">
  import { base } from '$app/paths';
  import { BLOG_URL } from '$lib/blog-metadata';

  let {
    filename,
    alt,
    hideImage = false
  }: {
    filename: string;
    alt?: string;
    hideImage?: boolean;
  } = $props();

  let src = $derived(`${base}/img/${filename}`);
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
