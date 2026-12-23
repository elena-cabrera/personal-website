import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    // How the post reads in the homepage list: "shortTitle, note".
    shortTitle: z.string().optional(),
    note: z.string().optional(),
    date: z.coerce.date(),
    category: z.string(),
    thumbnail: z.string(),
    description: z.string(),
  }),
});

export const collections = { blog };
