import { satteri } from '@astrojs/markdown-satteri'
import react from '@astrojs/react'
import { defineConfig } from 'astro/config'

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
      hastPlugins: [externalLinks],
      // Keep the quotes and dashes of each post exactly as they were written.
      features: { smartPunctuation: false },
    }),
  },
})
