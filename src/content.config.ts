import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // Public URL of the post, for example /blog/hola
      path: z.string().regex(/^\/blog\/[^/]+$/),
      category: z.string(),
      tags: z.array(z.coerce.string()).default([]),
      published: z.boolean(),
      date: z.coerce.date(),
      featuredImage: image(),
    }),
})

export const collections = { posts }
