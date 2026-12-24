<script lang="ts">
  import { BLOG_URL } from '#lib/blog-metadata.js';

  let { path }: { path: string } = $props();

  let href = $derived(`${BLOG_URL}${path}`);
</script>

<svelte:head>
  <link rel="canonical" {href} />
  <meta property="og:url" content={href} />
</svelte:head>
