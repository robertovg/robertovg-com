import type { APIRoute } from 'astro'
import { getFeedItems } from '../lib/feed'
import { site } from '../lib/site'

const cdata = (value: string) => `<![CDATA[${value.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`

export const GET: APIRoute = async () => {
  const items = await getFeedItems()
  const icon = `${site.url}/favicons/android-chrome-192x192.png`

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom" version="2.0">
<channel>
<title>${cdata(site.title)}</title>
<description>${cdata(site.description)}</description>
<link>${site.url}</link>
<image><url>${icon}</url><title>${site.title}</title><link>${site.url}</link></image>
<generator>Astro</generator>
<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
<atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
${items
  .map(
    item => `<item>
<title>${cdata(item.title)}</title>
<description>${cdata(item.html)}</description>
<link>${item.url}</link>
<guid isPermaLink="false">${item.url}</guid>
${item.tags.map(tag => `<category>${cdata(tag)}</category>`).join('')}
<dc:creator>${cdata(site.title)}</dc:creator>
<pubDate>${item.date.toUTCString()}</pubDate>
</item>`,
  )
  .join('\n')}
</channel>
</rss>
`

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
