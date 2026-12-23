import { getCollection, type CollectionEntry } from 'astro:content'

export type Post = CollectionEntry<'posts'>

/** Published posts, newest first. */
export async function getPublishedPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => data.published)
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export function formatDate(date: Date, month: 'short' | 'long'): string {
  const day = String(date.getUTCDate()).padStart(2, '0')
  const monthName = date.toLocaleString('en-US', { month, timeZone: 'UTC' })
  return `${day} ${monthName}, ${date.getUTCFullYear()}`
}

/** First words of a post as plain text, for the description meta tags. */
export function getExcerpt(html: string, maxLength = 200): string {
  const text = html
    .replace(/<pre[\s\S]*?<\/pre>/g, ' ')
    .replace(/<\/(p|h[1-6]|li|blockquote)>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code: string) =>
      String.fromCodePoint(code[0] === 'x' ? parseInt(code.slice(1), 16) : Number(code)),
    )
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

  if (text.length <= maxLength) return text
  return `${text.slice(0, text.lastIndexOf(' ', maxLength)).replace(/[\s,.;:]+$/, '')}…`
}
