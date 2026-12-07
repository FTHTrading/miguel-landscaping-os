import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getNeighborhoodBySlug, NEIGHBORHOODS, SERVICE_CATALOG } from '@/lib/neighborhoods';
import { AreaPageClient } from '@/components/consumer/AreaPageClient';

export function generateStaticParams() {
  return NEIGHBORHOODS.map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const area = getNeighborhoodBySlug(slug);
  if (!area) {
    return { title: "Area Not Found | Miguel's Landscaping" };
  }
  return {
    title: `${area.name}, FL Lawn Care & Palm Trimming | Miguel's Landscaping`,
    description: `${area.description.en} Serving ZIP codes ${area.zipCodes.join(', ')} in ${area.county}.`,
  };
}

export default async function AreaLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const area = getNeighborhoodBySlug(slug);
  if (!area) notFound();

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: `Miguel's Landscaping — ${area.name}`,
      url: `${baseUrl}/areas/${area.slug}`,
      telephone: '+1-407-555-0194',
      areaServed: {
        '@type': 'City',
        name: area.name,
        postalCode: area.zipCodes,
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: area.lat,
        longitude: area.lng,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      serviceType: 'Lawn Care, Sod Installation & Palm Trimming',
      provider: {
        '@type': 'LocalBusiness',
        name: "Miguel's Landscaping Company",
      },
      areaServed: `${area.name}, FL`,
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: `${area.name} Landscaping Services`,
        itemListElement: SERVICE_CATALOG.map((s) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: s.name.en,
            description: s.summary.en,
          },
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: area.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q.en,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a.en,
        },
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <AreaPageClient area={area} />
    </>
  );
}
