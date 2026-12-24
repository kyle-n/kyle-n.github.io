import {
  BLOG_AUTHOR,
  BLOG_AUTHOR_EMAIL,
  BLOG_DESCRIPTION,
  BLOG_TITLE,
  BLOG_URL,
  DEFAULT_POSTS_PER_PAGE
} from '#lib/blog-metadata.js';
import { getAllPosts, getCorrectedPostDate } from '#lib/post-handlers.js';
import { create } from 'xmlbuilder2';
import { JSDOM } from 'jsdom';
import { readFile } from 'fs/promises';
import { unified } from 'unified';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import remarkGfm from 'remark-gfm';
import { render } from 'svelte/server';
import type { Component } from 'svelte';

export const prerender = true;

export async function GET() {
  const headers = {
    'Cache-Control': 'max-age=0, s-maxage=3600',
    'Content-Type': 'application/xml'
  };
  return new Response(await getRssXml(), { headers });
}

// prettier-ignore
async function getRssXml(): Promise<string> {
  const allPosts = await getAllPosts();
  const rssPosts = allPosts.slice(0, DEFAULT_POSTS_PER_PAGE);
  const rssUrl = `${BLOG_URL}/rss.xml`;
  const root = create({ version: '1.0', encoding: 'utf-8' })
  .ele('feed', {
    xmlns: 'http://www.w3.org/2005/Atom',
  })
    .ele('title').txt(BLOG_TITLE).up()
    .ele('link', { href: BLOG_URL }).up()
    .ele('link', { rel: 'self', href: rssUrl }).up()
    .ele('updated').txt(new Date().toISOString()).up()
    .ele('id').txt(BLOG_URL).up()
    .ele('author')
      .ele('name').txt(BLOG_AUTHOR).up()
      .ele('email').txt(BLOG_AUTHOR_EMAIL).up()
    .up()
    .ele('subtitle').txt(BLOG_DESCRIPTION).up()

  for await (const post of rssPosts) {
    const pubDate = getCorrectedPostDate(post.metadata.date);
    const postUrl = `${BLOG_URL}/blog/${post.postPath}`;
    const postHtml = await getHtmlForPost(post.postPath, post.metadata.image, post.metadata.caption);
    const summary = post.metadata.description;

    root.ele('entry')
      .ele('title').txt(post.metadata.title).up()
      .ele('link', { href: postUrl }).up()
      .ele('updated').txt(pubDate).up()
      .ele('id').txt(postUrl).up()
      .ele('content', { type: 'html' }).txt(postHtml).up()
      .ele('summary').txt(summary).up()
    .up();
  }

  return root.end()
}

async function getHtmlForPost(
  postPath: string,
  leadImageFilename?: string,
  leadImageCaption?: string
): Promise<string> {
  const postMarkdownWithFrontmatter = await readFile(
    `./posts/${postPath}.md`,
    'utf-8'
  );
  const postMarkdown = postMarkdownWithFrontmatter
    .split('---')
    .slice(2)
    .join('---')
    .trim();

  testContentForNonBreakingSpaces(postMarkdown, postPath);

  const processedMarkdown = await unified()
    .use(remarkParse)
    // GFM is a parser extension (tables, strikethrough, task lists,
    // footnotes); it must be registered with the parser, not after
    // remark-rehype has already converted the tree to hast
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify)
    .process(postMarkdown);
  let postHtml = processedMarkdown.toString();

  // prevents HTML in code tags from being rendered, while preserving raw HTML in post Markdown
  let codeBlockTally = 0;
  const preStart = '<pre>';
  const preEnd = '</pre>';
  const encodedLeftArrow = '&#x3C;';
  const encodedPreEnd = encodedLeftArrow + '/pre>';
  const dummyLeftArrow = '&amp;lt;';
  for (let i = 0; i < postHtml.length; i++) {
    const possiblePreStart = postHtml.slice(i, i + preStart.length);
    if (possiblePreStart === preStart) {
      codeBlockTally++;
    }

    const possiblePreEnd = postHtml.slice(i, i + preEnd.length);
    if (possiblePreEnd === preEnd) {
      codeBlockTally--;
    }

    const possibleEncodedLeftArrow = postHtml.slice(
      i,
      i + encodedLeftArrow.length
    );
    if (possibleEncodedLeftArrow === encodedLeftArrow) {
      const isEncodedPreEnd =
        postHtml.slice(i, i + encodedPreEnd.length) === encodedPreEnd;
      if (codeBlockTally > 0 && !isEncodedPreEnd) {
        postHtml =
          postHtml.slice(0, i) +
          dummyLeftArrow +
          postHtml.slice(i + encodedLeftArrow.length);
      } else {
        postHtml =
          postHtml.slice(0, i) +
          '<' +
          postHtml.slice(i + encodedLeftArrow.length);
      }
      i = i - 2;
    }
  }

  const postDom = new JSDOM();
  postDom.window.document.body.innerHTML = postHtml;

  addImgPrefixToImages(postDom);
  removeBasePrefixFromElements(postDom);
  inlineFootnotes(postDom);
  await convertYouTubeEmbedsToLinks(postDom);
  await convertVideoComponentsToVideos(postDom);
  stripScriptsAndComments(postDom);

  if (leadImageFilename) {
    const leadImage = postDom.window.document.createElement('img');
    leadImage.src = `/img/${leadImageFilename}`;
    if (leadImageCaption) {
      const caption = postDom.window.document.createElement('caption');
      caption.textContent = leadImageCaption;
      postDom.window.document.body.prepend(caption);
    }
    postDom.window.document.body.prepend(leadImage);
  }
  return postDom.window.document.body.innerHTML;
}

function addImgPrefixToImages(dom: JSDOM): void {
  const allImages = Array.from(
    dom.window.document.getElementsByTagName('img')
  ) as HTMLImageElement[];
  allImages.forEach(image => {
    const src = image.getAttribute('src');
    if (src) {
      image.setAttribute('src', `/img/${src}`);
    }
  });
}

function removeBasePrefixFromElements(dom: JSDOM): void {
  const basePrefix = '{base}';
  const encodedBasePrefix = encodeURIComponent(basePrefix);
  const allElements = Array.from(dom.window.document.getElementsByTagName('*'));
  allElements.forEach(element => {
    const href = element.getAttribute('href');
    if (href?.startsWith(basePrefix)) {
      element.setAttribute('href', href.slice(basePrefix.length));
    }
    if (href?.startsWith(encodedBasePrefix)) {
      element.setAttribute('href', href.slice(encodedBasePrefix.length));
    }
    const src = element.getAttribute('src');
    if (src?.startsWith(basePrefix)) {
      element.setAttribute('src', src.slice(basePrefix.length));
    }
    if (src?.startsWith(encodedBasePrefix)) {
      element.setAttribute('src', src.slice(encodedBasePrefix.length));
    }
  });
}

function inlineFootnotes(dom: JSDOM): void {
  const footnoteLinkPrefix = '#user-content-fn-';
  const prefixToRemove = '#user-content-';
  const allLinks = Array.from(dom.window.document.getElementsByTagName('a'));
  allLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href?.startsWith(footnoteLinkPrefix)) {
      const newFootnoteHref = '#' + href.slice(prefixToRemove.length);
      const footnoteContentElem = dom.window.document.getElementById(
        href.slice(1)
      ) as HTMLLIElement | null;
      footnoteContentElem?.setAttribute('id', newFootnoteHref.slice(1));
      link.setAttribute('href', newFootnoteHref);
    }
  });
}

async function convertYouTubeEmbedsToLinks(dom: JSDOM): Promise<void> {
  dom.window.document.body.innerHTML =
    dom.window.document.body.innerHTML.replaceAll(
      '&amp;lt;iframe',
      '&#x3C;iframe'
    );
  dom.window.document.body.innerHTML =
    dom.window.document.body.innerHTML.replaceAll(
      '&amp;lt;/iframe',
      '&#x3C;/iframe'
    );

  const youtubeEmbedComponentTextNodes: Node[] = [];
  const walker = dom.window.document.createTreeWalker(
    dom.window.document.body,
    4
  );
  while (walker.nextNode()) {
    if (
      walker.currentNode.textContent
        ?.toLowerCase()
        .startsWith('\n&lt;youtubeembed')
    ) {
      youtubeEmbedComponentTextNodes.push(walker.currentNode);
    }
  }
  const files = import.meta.glob('../../lib/components/youtube-embed.svelte', {
    as: 'svelte'
  });
  const component = (await Object.values(files)[0]()) as {
    default: Component<{ id: string }>;
  };
  youtubeEmbedComponentTextNodes.forEach(embedComponentTextNode => {
    const youtubeEmbed = embedComponentTextNode.textContent?.trim() ?? '';
    const videoId = youtubeEmbed.slice(
      youtubeEmbed.indexOf('id="') + 'id="'.length,
      youtubeEmbed.indexOf('"', youtubeEmbed.indexOf('id="') + 'id="'.length)
    );
    const embedHtml = render(component.default, {
      props: { id: videoId }
    }).body;
    const iframeContainer = dom.window.document.createElement('div');
    iframeContainer.innerHTML = embedHtml;
    embedComponentTextNode.parentElement?.replaceChild(
      iframeContainer,
      embedComponentTextNode
    );
  });
}

// Removes top-level <script> base imports from the post body
// Should leave <script>s in code blocks alone
function stripScriptsAndComments(dom: JSDOM): void {
  const encodedScriptOpeningTag = '&lt;script';
  const encodedCommentOpeningTag = '&lt;!--';
  dom.window.document.body.childNodes.forEach(node => {
    const textContent = node.textContent?.trim() ?? '';
    if (
      node.nodeType === dom.window.Node.TEXT_NODE &&
      (textContent.startsWith(encodedScriptOpeningTag) ||
        textContent.startsWith(encodedCommentOpeningTag))
    ) {
      node.remove();
    }
  });
}

// Non-standard spaces break the HTML parsing in feed readers
function testContentForNonBreakingSpaces(
  postContent: string,
  postPath: string
) {
  for (let i = 0; i < postContent.length; i++) {
    if (postContent.charCodeAt(i) === 160) {
      const leftBound = Math.max(0, i - 10);
      const rightBound = Math.min(postContent.length, i + 10);
      const snippet = postContent.slice(leftBound, rightBound);
      const errorMessage = `Post contains non-breaking spaces: ${postPath}\n\n${snippet}`;
      console.error(errorMessage, postPath);
      throw new Error(errorMessage);
    }
  }
}

async function convertVideoComponentsToVideos(dom: JSDOM): Promise<void> {
  const videoComponentTextNodes: Node[] = [];
  const walker = dom.window.document.createTreeWalker(
    dom.window.document.body,
    4
  );
  while (walker.nextNode()) {
    if (
      walker.currentNode.textContent
        ?.toLowerCase()
        .startsWith('\n&lt;inlinevideo')
    ) {
      videoComponentTextNodes.push(walker.currentNode);
    }
  }
  const files = import.meta.glob('../../lib/components/inline-video.svelte', {
    as: 'svelte'
  });
  const component = (await Object.values(files)[0]()) as {
    default: Component<{ filename: string }>;
  };
  videoComponentTextNodes.forEach(videoComponentTextNode => {
    const videoComponent = videoComponentTextNode.textContent?.trim() ?? '';
    const prefix = 'filename="';
    const videoSrc = videoComponent.slice(
      videoComponent.indexOf(prefix) + prefix.length,
      videoComponent.indexOf(
        '"',
        videoComponent.indexOf(prefix) + prefix.length
      )
    );
    const videoHtml = render(component.default, {
      props: { filename: videoSrc }
    }).body;
    const videoContainer = dom.window.document.createElement('div');
    videoContainer.innerHTML = videoHtml;
    videoComponentTextNode.parentElement?.replaceChild(
      videoContainer,
      videoComponentTextNode
    );
  });
}
