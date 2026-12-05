// app/robots.js — crawler rules for olympusverse.com.
import { SEO_SITE } from '@/lib/seo';
import { OWNER_ONLY } from '@/lib/seo-routes';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Owner-only routes stay out of search entirely: they are also
        // robots-noindex in their own layouts and out of the sitemap.
        // ARES is the owner-only security console — it must never be
        // indexed or described publicly. Same for the forge, the vault,
        // the console, and the admin routes.
        disallow: OWNER_ONLY.map((route) => `/${route}`),
      },
    ],
    sitemap: `${SEO_SITE.url}/sitemap.xml`,
  };
}
