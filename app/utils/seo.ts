export function usePageSeo(title: string, description: string, path: string) {
  const config = useRuntimeConfig()
  const origin = String(config.public.siteUrl).replace(/\/+$/, '')
  const url = origin + path
  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogType: 'website',
    ogSiteName: 'Obelisk Blood',
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogUrl: url,
    ogImage: origin + '/og.png',
    twitterCard: 'summary_large_image',
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: origin + '/og.png',
  })
  useHead({
    link: [{ rel: 'canonical', href: url }],
    script:
      path === '/'
        ? [
            {
              type: 'application/ld+json',
              innerHTML: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'SoftwareSourceCode',
                name: 'Obelisk Blood',
                description,
                url,
                programmingLanguage: ['Blood', 'JavaScript'],
                license: 'https://opensource.org/license/mit',
              }).replaceAll('<', '\\u003c'),
            },
          ]
        : [],
  })
}
