<script>
  import Header from '#lib/components/header.svelte';
  import Footer from '#lib/components/footer.svelte';
  import { BLOG_DOMAIN, BLOG_URL } from '#lib/blog-metadata.js';
  import './app.scss';

  let { children } = $props();
</script>

<svelte:head>
  <!-- Facebook -->
  <meta property="og:type" content="website" />

  <!-- Twitter -->
  <meta property="twitter:card" content="summary" />
  <meta property="twitter:domain" content={BLOG_DOMAIN} />
  <meta property="twitter:url" content={BLOG_URL} />
</svelte:head>

<Header />

{@render children()}

<Footer />
