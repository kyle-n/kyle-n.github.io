<script lang="ts">
  import { base } from '$app/paths';

  let {
    currentPage,
    totalPageCount
  }: {
    currentPage: number;
    totalPageCount: number;
  } = $props();

  let pageNumbers = $derived(
    Array.from({ length: totalPageCount }, (_, i) => i + 1)
  );
</script>

{#if totalPageCount > 1}
  <section>
    {#each pageNumbers as pageNumber (pageNumber)}
      {#if pageNumber === currentPage}
        <span>{pageNumber}</span>
      {:else}
        <a href={`${base}/blog/page/${pageNumber}`} class="jumpy-link">
          {pageNumber}
        </a>
      {/if}
    {/each}
  </section>
{/if}

<style lang="scss">
  section {
    display: flex;
    a,
    span {
      margin-right: 1.5rem;
    }
  }
</style>
