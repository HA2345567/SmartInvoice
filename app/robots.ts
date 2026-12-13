import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://smartinvoice.dev';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/auth/login', '/auth/signup', '/privacy', '/terms'],
        disallow: ['/dashboard/', '/api/', '/i/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
