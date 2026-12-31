# robertovg.com website

My personal webpage, where I can post from time to time, have general information about my self and try some "React applied to public site" techniques.

The code it-self is quite simple: static pages made with [Astro](https://astro.build/), blog posts in Markdown using a content collection and plain CSS. The only React component is the tool of the [Verifiable Bookmarklets](https://robertovg.com/projects/verifiable-bookmarklets/) page.

It was first implemented with Gatsby, and moved to Astro 7 in December 2026.

## Local setup

This repo now uses `npm` as the package manager.

### Requirements

- Node.js 22.23.4 or newer (`.nvmrc` uses 24)
- `npm`

### Install

```bash
npm install
```

### Run locally

```bash
npm run dev
```

or

```bash
npm start
```

### Build for production

```bash
npm run build
```

The site is generated in `dist/`. Use `npm run preview` to open it and `npm run check` to check the types.

### Write a post

Add a Markdown file to `src/posts` and its images to `src/posts/images`. The fields at the top of the file are described in `src/content.config.ts`.

## Deployment

The site is intended to run on **Cloudflare Pages**.

The repository now includes a Cloudflare Pages Function for the contact form at:

- `/api/contact`

That function:

- verifies Cloudflare Turnstile tokens
- sends the message through Resend
- keeps the browser-side form simple and static

The root `wrangler.toml` is included as a deployment reference for Pages builds and environment variables.

## Handcrafted solutions 👨‍💻

### CSS grid Menu with Fullscreen overlay menu (pure css) for mobile

Using [the check box hack](https://css-tricks.com/the-checkbox-hack/).

### Border Color For each page

This is a nice style inspired on [emotion](https://emotion.sh/). Help to fill the rest with of the page.

### Light and dark theme

The switch in the footer (`ThemeSwitch.astro`) offers light, dark or the theme of the device, which is the default. A script in `BaseLayout.astro` applies the choice before the first paint, as `data-theme` in `<html>`, and keeps it in the browser.

The colors of each theme are variables in `src/styles/global.css`. For anything that needs more than a color, use `:root[data-theme='dark']` instead of `prefers-color-scheme`, so it follows the switch. The pages of an app have no switch: they always follow the device, with `prefers-color-scheme`.

### --padding-base vars compatible with fixed and responsive

To make this flexible padding compatible with the header ( which is sometimes fixed or not ) I used some new css vars to adapt the padding of the main area and so show the background gradient.

### Projects with their own look

The pages of StrongList and WhatsInJSON look like their apps, light and dark, because many people arrive from a link inside them. Each one has a layout (`src/layouts/StrongListLayout.astro`, `src/layouts/WhatsInJSONLayout.astro`) and its colors and type in `src/styles/brands`. The header and the footer are the ones of the site, in the colors of the app.

### Images rendering using sharp technique

The `Image` component from Astro uses sharp to create every size of each image in webp.

`BlurImage.astro` shows a blurred preview of 20px, included in the HTML, until the image loads. Images inside posts get the same preview from the `image-previews` plugin in `astro.config.mjs`.

### Favicon

The icons are in `static/favicons`.

### Form

The contact form now uses a Cloudflare Pages Function instead of Netlify forms.

It includes:

- Cloudflare Turnstile protection
- server-side validation for email and message length
- Resend email delivery
- a post-submit redirect to the existing `/thanks/` page

Required environment variables for Cloudflare:

| Variable                    | Required          | Description                                                                   |
| --------------------------- | ----------------- | ----------------------------------------------------------------------------- |
| `PUBLIC_TURNSTILE_SITE_KEY` | Yes in production | Public Turnstile site key used by the browser form                            |
| `TURNSTILE_SECRET_KEY`      | Yes in production | Turnstile secret key used by `/api/contact`                                   |
| `RESEND_API_KEY`            | Yes in production | Resend API key used to send the contact email                                 |
| `FROM_EMAIL`                | Yes in production | Sender address used by Resend, for example `Website <noreply@yourdomain.com>` |
| `CONTACT_TO_EMAIL`          | Yes in production | Destination address for contact form messages                                 |

For local development you can set `TURNSTILE_SECRET_KEY=dev` to skip Turnstile verification.

### Fonts

Just used default system fonts approach described on [CSS tricks](https://css-tricks.com/snippets/css/system-font-stack/) as Github does. Easy way to have something readable and native for users and fast to load

### Avoiding exploitation of the window.opener API.

A small Markdown plugin in `astro.config.mjs` processes the external links of the posts to safe links using the proper solution (target='\_blank' rel="nofollow noopener noreferrer").

### Comments

There are no comments for now.

### Sitemap

`src/pages/sitemap.xml.ts`

### Feed

`src/pages/feed.xml.ts` and `src/pages/feed.json.ts`
