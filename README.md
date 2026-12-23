# Personal Website

Personal site built with [Astro](https://astro.build) and Tailwind CSS. Blog posts are Markdown content collections.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:4321

```bash
npm run build    # output → dist/
npm run preview  # preview production build
```

## Project Structure

```
/
├── public/                      # Static assets (copied as-is)
│   ├── assets/images/…          # Profile, work, blog shared images
│   └── blog/posts/{slug}/images # Post-specific images
├── src/
│   ├── content/
│   │   └── blog/                # Markdown blog posts
│   ├── components/              # Nav, ThemeToggle, CollectionCard
│   ├── layouts/BaseLayout.astro
│   ├── pages/
│   │   ├── index.astro          # Homepage
│   │   └── blog/posts/[slug].astro
│   ├── scripts/                 # Client JS (handwriting, collections)
│   └── styles/                  # global.css, home.css
└── vercel.json                  # Keeps /collections out of search engines
```

## How to Add a New Blog Post

### 1. Create the Markdown file

Add `src/content/blog/my-new-post.md`:

```md
---
title: My New Post
date: 2026-08-01
category: Technology
thumbnail: /assets/images/blog/my-thumbnail.jpg
description: Short summary for SEO / cards.
---

Your post in **Markdown**. Images, lists, headings all work.

![Diagram](/blog/posts/my-new-post/images/diagram.png)
```

The filename (without `.md`) is the URL slug → `/blog/posts/my-new-post`.

### 2. Add images (optional)

- Shared: `public/assets/images/blog/`
- Post-specific: `public/blog/posts/my-new-post/images/`

### 3. Make its share card

```bash
npm run generate:og
```

Writes `public/og/{slug}.jpg`, the image people see when they share the link. It shows the title and note; to add a figure, put a `<template id="{slug}">` in `scripts/og/og-card.html`.

### 4. Verify

```bash
npm run dev
```

The homepage blog section picks up new posts automatically (newest first).

## Frontmatter

| Field         | Description                                      |
|---------------|--------------------------------------------------|
| `title`       | Post title                                       |
| `shortTitle`  | Optional, shorter title for the homepage list    |
| `note`        | Optional, grey text after the title on the homepage |
| `date`        | `YYYY-MM-DD`                                     |
| `category`    | e.g. Product Management, AI                      |
| `thumbnail`   | Path under `/public` (not shown at the moment)   |
| `description` | Used for meta description                        |

## Project pages

A project without a site of its own gets a page at `/projects/{slug}/`: add `src/content/projects/{slug}.md`, put its installer in `public/downloads/`, and link it from `projects` in `src/pages/index.astro`. The page adds the download button and the steps macOS asks for the first time.

`public/downloads/mirror.json` holds the build number that Mirror checks for updates: change it together with `Mirror.dmg`.

## Visits

`/analytics` shows the visits to every site in `api/analytics.js`. It is unlisted, not private: anyone with the address can open it. It needs Vercel hosting, `VERCEL_API_TOKEN` in the project's environment variables, and Web Analytics turned on for each project.

## Deploy

Vercel builds and deploys every push to `main`, and gives each pull request its own preview.

`/collections` is unlisted like `/analytics`: `vercel.json` tells search engines to skip it, and it stays out of the sitemap.
