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

// Projects without a site of their own get a page here: what it is and how to get it.
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    note: z.string(),
    description: z.string(),
    // A Mac app served from public/downloads.
    download: z.object({ file: z.string(), size: z.string(), macos: z.number() }).optional(),
  }),
});

export const collections = { blog, projects };
