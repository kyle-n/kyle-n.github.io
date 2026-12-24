import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { mdsvex } from 'mdsvex';
import type { NodeView } from 'mdsvex';
import { anchors } from '@mdsvex/plugin-anchors';
import { external_links } from '@mdsvex/plugin-external-links';
import { references } from '@mdsvex/plugin-references';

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

export default defineConfig({
  plugins: [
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
    sveltekit()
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
