import type { APIRoute } from 'astro'
import { getFeedItems } from '../lib/feed'
import { site } from '../lib/site'

export const GET: APIRoute = async () => {
  const items = await getFeedItems()

  return Response.json({
    version: 'https://jsonfeed.org/version/1',
    title: site.title,
    description: site.description,
    home_page_url: site.url,
    feed_url: `${site.url}/feed.json`,
    favicon: `${site.url}/favicons/android-chrome-192x192.png`,
    author: { name: site.title },
    items: items.map(item => ({
      id: item.url,
      url: item.url,
      title: item.title,
      date_published: item.date.toISOString(),
      date_modified: item.date.toISOString(),
      content_html: item.html,
      tags: item.tags,
    })),
  })
}
