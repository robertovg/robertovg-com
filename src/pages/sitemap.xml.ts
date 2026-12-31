import type { APIRoute } from 'astro'
import { getPublishedPosts } from '../lib/posts'
import { canonicalUrl } from '../lib/site'

// App Store policy and support pages stay out of the sitemap.
const excluded = [
  '/404',
  '/projects/stronglist/privacy',
  '/projects/stronglist/support',
  '/projects/whatsinjson/privacy',
  '/projects/whatsinjson/support',
]

export const GET: APIRoute = async () => {
  const pages = Object.keys(import.meta.glob('./**/*.astro'))
    .filter(file => !file.includes('['))
    .map(file => file.replace(/^\./, '').replace(/(\/index)?\.astro$/, ''))
    .filter(path => !excluded.includes(path))
  const posts = (await getPublishedPosts()).map(({ data }) => data.path)

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages, ...posts].map(path => `<url><loc>${canonicalUrl(path)}</loc></url>`).join('\n')}
</urlset>
`

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
