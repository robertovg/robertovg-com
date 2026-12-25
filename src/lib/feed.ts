import { render } from 'astro:content'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { getPublishedPosts } from './posts'
import { site } from './site'

/** Posts ready for the feeds, with their HTML and absolute URLs. */
export async function getFeedItems() {
  const container = await AstroContainer.create()
  const posts = await getPublishedPosts()

  return Promise.all(
    posts.map(async ({ data, ...post }) => {
      const { Content } = await render({ data, ...post })
      const html = await container.renderToString(Content)

      return {
        // Feed readers use this value to know which posts are new, so it has to
        // stay without the trailing slash, as it has always been published.
        url: `${site.url}${data.path}`,
        title: data.title,
        date: data.date,
        tags: data.tags,
        html: html
          .replace(/^<!DOCTYPE html>/i, '')
          // Feed readers do not have the styles of the blurred previews.
          .replace(/<a class="blur-image"[^>]*>(<img[^>]*>)<\/a>/g, '$1')
          .replace(/ srcset="[^"]*"/g, '')
          .replace(/ (src|href)="\/(?!\/)/g, ` $1="${site.url}/`)
          .trim(),
      }
    }),
  )
}
