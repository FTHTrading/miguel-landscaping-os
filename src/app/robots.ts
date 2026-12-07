import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/areas/', '/llms.txt', '/.well-known/ai-plugin.json', '/api/agent/catalog'],
        disallow: ['/admin', '/api/vault'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
