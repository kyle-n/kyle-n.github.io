import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const dev = process.argv.includes('dev');
const base = dev ? '' : process.env.BASE_PATH;

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: [vitePreprocess()],

  extensions: ['.svelte', '.md'],

  kit: {
    adapter: adapter(),
    paths: {
      base
    },
    inlineStyleThreshold: 1024
  }
};

export default config;
