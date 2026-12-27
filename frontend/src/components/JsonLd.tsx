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
    }
  | {
      type: 'ItemList';
      name: string;
      items: { name: string; url: string; description?: string }[];
    }
  | {
      type: 'Service';
      name: string;
      description: string;
      providerName: string;
      providerUrl: string;
      serviceType: string;
      url: string;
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
    case 'ItemList':
      return {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: schema.name,
        itemListElement: schema.items.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          url: item.url,
          description: item.description,
        })),
      };
    case 'Service':
      return {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: schema.name,
        description: schema.description,
        serviceType: schema.serviceType,
        url: schema.url,
        provider: {
          '@type': 'Organization',
          name: schema.providerName,
          url: schema.providerUrl,
        },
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
