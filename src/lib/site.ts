export const site = {
  title: 'Roberto Vázquez González',
  description: 'Roberto Vázquez González Personal Web Site',
  url: 'https://robertovg.com',
}

export const pageLinks = [
  { label: '', link: '/', gradientTop: '#053768', gradientBottom: '#1cefff' },
  { label: '', link: '/uses/', gradientTop: '#b96417', gradientBottom: '#ffcd7e' },
  { label: 'about', link: '/about/', gradientTop: '#b96417', gradientBottom: '#ffcd7e' },
  { label: 'projects', link: '/projects/', gradientTop: '#4c0688', gradientBottom: '#ed87f5' },
  { label: 'contact', link: '/contact/', gradientTop: '#b50c24', gradientBottom: '#da7693' },
  { label: 'blog', link: '/blog/', gradientTop: '#487b31', gradientBottom: '#bbf96d' },
]

export type PageLink = (typeof pageLinks)[number]

/** The section a URL belongs to, which decides the colors of the page. */
export function getActualPage(pathname: string): PageLink {
  return pageLinks.find(({ link }) => link !== '/' && pathname.includes(link)) || pageLinks[0]
}

// The site is served with trailing slashes (the version without it answers
// with a 308 redirect), so canonical and og:url always end with "/".
export function canonicalUrl(pathname: string): string {
  const path = pathname.replace(/^\/*/, '/')
  return `${site.url}${path.endsWith('/') ? path : `${path}/`}`
}
