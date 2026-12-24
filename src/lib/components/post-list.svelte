<script lang="ts">
  import type { PostLink } from '#lib/types.js';
  import PostDate from './post-date.svelte';

  let { posts }: { posts: PostLink[] } = $props();
</script>

{#each posts as post (post.postPath)}
  <div class="post-preview">
    <a href={'/blog/' + post.postPath}>
      <h3>{post.metadata.title}</h3>
      <PostDate date={post.metadata.date} />
    </a>
  </div>
{/each}
