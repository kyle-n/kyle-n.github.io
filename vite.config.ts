import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import { mdsvex } from 'mdsvex';
import type { NodeView } from 'mdsvex';
import { anchors } from '@mdsvex/plugin-anchors';
import { external_links } from '@mdsvex/plugin-external-links';
import { references } from '@mdsvex/plugin-references';
import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const dev = process.argv.includes('dev');
let BLOG_URL;
if (dev) {
  BLOG_URL = 'http://localhost:5173';
} else {
  BLOG_URL = 'https://kylenazario.com';
}

// Stands in for rehype-plugin-image-native-lazy-loading
const lazyImages = {
  name: 'lazy_images',
  parse: {
    image: {
      parse(node: NodeView) {
        node.attrs.loading = 'lazy';
      }
    }
  }
};

// 0.x added rel="nofollow" to links resolved from reference definitions
// too, but @mdsvex/plugin-external-links only sees links written inline,
// so walk the finished tree and tag the rest
const referenceLinkRels = {
  name: 'reference_link_rels',
  parse: {
    document(root: NodeView) {
      const tagExternal = (node: NodeView) => {
        if (node.type === 'link') {
          const href = node.href;
          if (typeof href === 'string' && /^https?:\/\//i.test(href)) {
            const rel =
              typeof node.attrs.rel === 'string' ? node.attrs.rel : '';
            const tokens = rel.split(/\s+/).filter(Boolean);
            if (!tokens.includes('nofollow')) {
              node.attrs.rel = [...tokens, 'nofollow'].join(' ');
            }
          }
        }
        let child = node.first_child;
        while (child) {
          tagExternal(child);
          child = child.next;
        }
      };
      tagExternal(root);
    }
  }
};

// jsdom resolves its sync-XHR worker file with a module-scope
// require.resolve(). Rolldown's ESM server output rewrites that to
// __require.resolve(...), but the CJS interop shim has no .resolve, so
// loading the bundled chunk crashes before prerendering can run. The
// sync-XHR path is never exercised by this pipeline, so stub the
// resolution out; getSyncWorker() would only throw if it were used.
const jsdomSyncWorkerStub: Plugin = {
  name: 'jsdom_sync_worker_stub',
  transform(code, id) {
    if (!id.includes('/jsdom/lib/jsdom/living/xhr/XMLHttpRequest-impl.js')) {
      return null;
    }
    const patched = code.replace(
      /require\.resolve\(\s*["']\.\/xhr-sync-worker\.js["']\s*\)/,
      'null'
    );
    if (patched === code) {
      this.warn(
        'jsdom_sync_worker_stub: expected require.resolve() call not found; jsdom may have changed'
      );
      return null;
    }
    return { code: patched, map: null };
  }
};

export default defineConfig({
  plugins: [
    jsdomSyncWorkerStub,
    mdsvex({
      extensions: ['.md'],
      // images are not imported as assets; rewrite() prefixes them instead
      import_images: false,
      // stands in for rehype-slug
      heading_ids: true,
      // 0.x ran smartypants by default
      smart_punctuation: true,
      // stands in for @pondorasti/remark-img-links
      rewrite(url, { type }) {
        if (type === 'image') {
          return new URL(url.replace(/^\//, ''), BLOG_URL + '/img/').href;
        }
      },
      plugins: [
        // links bare urls, which mdsvex no longer autolinks
        references({ linkify: true }),
        // 0.x added rel="nofollow" to every external link
        external_links({ rel: ['nofollow'] }),
        // stands in for rehype-autolink-headings
        anchors({ position: 'prepend', attrs: { class: 'icon icon-link' } }),
        lazyImages,
        referenceLinkRels
      ]
    }),
    // Kit 3 moved svelte.config.js options into the plugin
    sveltekit({
      preprocess: [vitePreprocess()],
      extensions: ['.svelte', '.md'],
      inlineStyleThreshold: 1024,
      adapter: adapter()
    })
  ],
  build: {
    rollupOptions: {
      checks: {
        pluginTimings: false
      }
    }
  },
  server: {
    fs: {
      allow: ['./posts']
    },
    host: '0.0.0.0'
  }
});
