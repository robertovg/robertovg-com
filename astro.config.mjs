import { fileURLToPath } from 'node:url'
import { satteri } from '@astrojs/markdown-satteri'
import react from '@astrojs/react'
import { defineConfig } from 'astro/config'
import { previewStyle } from './src/lib/preview.js'

// Open links to other sites in a new tab, without giving them access to window.opener.
const externalLinks = {
  name: 'external-links',
  element: {
    filter: ['a'],
    visit(node, ctx) {
      if (!/^https?:\/\//i.test(node.properties.href || '')) return

      ctx.setProperty(node, 'target', '_blank')
      ctx.setProperty(node, 'rel', 'nofollow noopener noreferrer')
    },
  },
}

// Give the images of the posts the same blurred preview as BlurImage.astro.
// PostContent.astro adds the link to the full size image.
const imagePreviews = {
  name: 'image-previews',
  element: {
    filter: ['img'],
    async visit(node, ctx) {
      const src = String(node.properties.src || '')
      if (!src.startsWith('.') || !ctx.fileURL) return

      ctx.wrapNode(node, {
        type: 'element',
        tagName: 'a',
        properties: {
          className: ['blur-image'],
          style: await previewStyle(fileURLToPath(new URL(src, ctx.fileURL))),
        },
        children: [],
      })
    },
  },
}

export default defineConfig({
  site: 'https://robertovg.com',
  trailingSlash: 'ignore',
  // Favicons, _headers and _redirects, copied as they are.
  publicDir: './static',
  outDir: './dist',
  integrations: [react()],
  image: {
    layout: 'constrained',
  },
  markdown: {
    syntaxHighlight: 'prism',
    processor: satteri({
      hastPlugins: [externalLinks, imagePreviews],
      // Keep the quotes and dashes of each post exactly as they were written.
      features: { smartPunctuation: false },
    }),
  },
})
