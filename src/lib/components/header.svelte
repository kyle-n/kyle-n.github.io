<script lang="ts">
  import { BLOG_TITLE } from '#lib/blog-metadata.js';

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Blog', href: '/blog/page/1' },
    { name: 'Contact', href: '/contact' }
  ];
</script>

<header>
  <h1>{BLOG_TITLE}</h1>
  <nav>
    {#each navLinks as { name, href } (href)}
      <a {href} class="jumpy-link">{name}</a>
    {/each}
  </nav>
</header>

<style>
  nav {
    display: flex;
    justify-content: space-around;
  }
</style>
