<script lang="ts">
  import { base } from '$app/paths';
  import { getRelatedPosts } from '$lib/post-handlers';

  let {
    parentPostKeywords,
    parentPostTitle,
    parentPostRelatedLinks
  }: {
    parentPostKeywords?: string;
    parentPostTitle: string;
    parentPostRelatedLinks?: Record<string, string>;
  } = $props();

  let gettingRelatedPosts = $derived(
    getRelatedPosts(parentPostTitle, parentPostKeywords)
  );
</script>

{#await gettingRelatedPosts then relatedPosts}
  {#if relatedPosts.length > 0}
    <div class="related-posts">
      <h2>See also</h2>
      <ul>
        {#each Object.entries(parentPostRelatedLinks ?? {}) as [name, href] (name)}
          <li>
            <a {href} target="_blank">{name}</a>
          </li>
        {/each}
        {#each relatedPosts as post (post.postPath)}
          <li>
            <a href={base + '/blog/' + post.postPath}>{post.metadata.title}</a>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
{/await}
