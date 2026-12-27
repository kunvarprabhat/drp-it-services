export type JsonLdSchema =
  | {
      type: 'Organization';
      name: string;
      url: string;
      email?: string;
      telephone?: string;
      description?: string;
      sameAs?: string[];
    }
  | {
      type: 'WebSite';
      name: string;
      url: string;
    }
  | {
      type: 'BreadcrumbList';
      items: { name: string; url: string }[];
    }
  | {
      type: 'FAQPage';
      items: { question: string; answer: string }[];
    };

function buildPayload(schema: JsonLdSchema): Record<string, unknown> {
  switch (schema.type) {
    case 'Organization':
      return {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: schema.name,
        url: schema.url,
        email: schema.email,
        telephone: schema.telephone,
        description: schema.description,
        sameAs: schema.sameAs,
      };
    case 'WebSite':
      return {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: schema.name,
        url: schema.url,
      };
    case 'BreadcrumbList':
      return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: schema.items.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          item: item.url,
        })),
      };
    case 'FAQPage':
      return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: schema.items.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      };
  }
}

export default function JsonLd({ schema }: { schema: JsonLdSchema }) {
  const payload = buildPayload(schema);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }}
    />
  );
}
