import { createRequire } from 'node:module';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import { mdsvex } from 'mdsvex';
import type { NodeView } from 'mdsvex';
import type { Highlighter } from 'mdsvex/highlight';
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

const require = createRequire(import.meta.url);

// mdsvex 0.x bundled prismjs, and the site's prism-vs/prism-xonokai themes
// style its .token.* classes; 1.2's built-in twinkleplop emits .tok.* classes
// instead, which no stylesheet here covers. Highlight with prismjs directly
// to restore the pre-migration markup.
const Prism = require('prismjs') as typeof import('prismjs');
// grammars for the languages used in posts (core provides markup/html/xml,
// css, clike and javascript)
require('prismjs/components/prism-typescript.js');
require('prismjs/components/prism-jsx.js');
require('prismjs/components/prism-tsx.js');
require('prismjs/components/prism-bash.js');
require('prismjs/components/prism-powershell.js');
require('prismjs/components/prism-json.js');
require('prismjs/components/prism-yaml.js');
require('prismjs/components/prism-sql.js');
require('prismjs/components/prism-swift.js');
require('prismjs/components/prism-markdown.js');
require('prism-svelte');

// fence language -> prismjs grammar name; anything else renders plain
const grammarFor: Record<string, string> = {
  ts: 'typescript',
  tsx: 'tsx',
  html: 'markup',
  xml: 'markup',
  javascript: 'javascript',
  js: 'javascript',
  svelte: 'svelte',
  swift: 'swift',
  sh: 'bash',
  shell: 'bash',
  bash: 'bash',
  powershell: 'powershell',
  markdown: 'markdown',
  md: 'markdown',
  json: 'json',
  css: 'css',
  yaml: 'yaml',
  yml: 'yaml',
  sql: 'sql'
};

const highlightCode: Highlighter = (code, { lang, inline }) => {
  if (inline) {
    return null;
  }
  const language = lang.toLowerCase();
  const grammar = grammarFor[language] ?? language;
  const definition = Prism.languages[grammar];
  // the languages map also carries helper functions (extend, insertBefore...)
  if (typeof definition !== 'object') {
    return null;
  }
  const highlighted = Prism.highlight(code, definition, grammar);
  return `<pre class="language-${language}"><code class="language-${language}">${highlighted}</code></pre>`;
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
      // 0.x bundled prismjs; emit the same .token.* markup the themes expect
      highlight: highlightCode,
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
