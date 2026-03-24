// ============================================================
// Webb's Cigars — SEO Configuration
// Centralized SEO constants used across the site
// ============================================================

export const SEO_CONFIG = {
  siteName: "Webb's Cigars",
  siteTagline: 'Hand Rolled in Texas | DAMNEAR PERFECT',
  defaultTitle: "Webb's Cigars | Hand Rolled in Texas | DAMNEAR PERFECT",
  defaultDescription:
    "Webb's Cigars — Hand-rolled 72 Ring Gauge cigars from Houston, TX. Built for a bigger smoke. A rarer experience. Shop premium cigars crafted using the traditional entubado technique.",
  defaultImage:
    'https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png',
  logo: 'https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png',
  phone: '+12818040963',
  phoneDisplay: '281.804.0963',
  email: 'info@webbscigars.com',
  address: {
    streetAddress: 'Houston',
    addressLocality: 'Houston',
    addressRegion: 'TX',
    postalCode: '77016',
    addressCountry: 'US',
  },
  social: {
    instagram: 'https://www.instagram.com/webbscigars',
    facebook: 'https://www.facebook.com/webbscigars',
    twitter: 'https://x.com/webbscigars',
  },
  // Business hours (Mon-Sat 10am-6pm, Sun Closed — adjust as needed)
  openingHours: [
    { dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '10:00', closes: '18:00' },
    { dayOfWeek: ['Saturday'], opens: '10:00', closes: '16:00' },
  ],
};

/**
 * Generate the LocalBusiness JSON-LD schema
 */
export function getLocalBusinessSchema(baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TobaccoStore',
    '@id': `${baseUrl}/#organization`,
    name: SEO_CONFIG.siteName,
    description: SEO_CONFIG.defaultDescription,
    url: baseUrl,
    logo: SEO_CONFIG.logo,
    image: SEO_CONFIG.defaultImage,
    telephone: SEO_CONFIG.phone,
    email: SEO_CONFIG.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SEO_CONFIG.address.streetAddress,
      addressLocality: SEO_CONFIG.address.addressLocality,
      addressRegion: SEO_CONFIG.address.addressRegion,
      postalCode: SEO_CONFIG.address.postalCode,
      addressCountry: SEO_CONFIG.address.addressCountry,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 29.8168,
      longitude: -95.3208,
    },
    openingHoursSpecification: SEO_CONFIG.openingHours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.dayOfWeek,
      opens: h.opens,
      closes: h.closes,
    })),
    sameAs: [
      SEO_CONFIG.social.instagram,
      SEO_CONFIG.social.facebook,
      SEO_CONFIG.social.twitter,
    ],
    priceRange: '$$',
    currenciesAccepted: 'USD',
    paymentAccepted: 'Cash, Credit Card',
  };
}

/**
 * Generate a Product JSON-LD schema
 */
export function getProductSchema(
  product: {
    name: string;
    description?: string;
    images?: string[];
    price: number; // in cents
    sku?: string;
    handle?: string;
    vendor?: string;
    metadata?: Record<string, any>;
  },
  baseUrl: string,
  reviewData?: { count: number; avg: number }
) {
  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || `${product.name} — Premium hand-rolled cigar by Webb's Cigars.`,
    image: product.images && product.images.length > 0 ? product.images : [SEO_CONFIG.defaultImage],
    sku: product.sku || product.handle || undefined,
    brand: {
      '@type': 'Brand',
      name: product.vendor || "Webb's Cigars",
    },
    manufacturer: {
      '@type': 'Organization',
      name: "Webb's Cigars",
    },
    url: `${baseUrl}/product/${product.handle}`,
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/product/${product.handle}`,
      priceCurrency: 'USD',
      price: (product.price / 100).toFixed(2),
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization',
        name: "Webb's Cigars",
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: '0',
          currency: 'USD',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'US',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 3,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 3,
            maxValue: 7,
            unitCode: 'DAY',
          },
        },
      },
    },
  };

  // Add additional product properties from metadata
  if (product.metadata) {
    if (product.metadata.wrapper) {
      schema.material = product.metadata.wrapper;
    }
    if (product.metadata.origin) {
      schema.countryOfOrigin = {
        '@type': 'Country',
        name: product.metadata.origin,
      };
    }
  }

  // Add aggregate rating if reviews exist
  if (reviewData && reviewData.count > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: reviewData.avg.toFixed(1),
      reviewCount: reviewData.count,
      bestRating: '5',
      worstRating: '1',
    };
  }

  return schema;
}

/**
 * Generate a CollectionPage (ItemList) JSON-LD schema
 */
export function getCollectionSchema(
  collection: { title: string; description?: string; handle: string },
  products: Array<{ name: string; handle: string; images?: string[]; price: number }>,
  baseUrl: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: collection.title,
    description: collection.description || `${collection.title} — Webb's Cigars collection.`,
    url: `${baseUrl}/collections/${collection.handle}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${baseUrl}/product/${p.handle}`,
        name: p.name,
        image: p.images?.[0] || SEO_CONFIG.defaultImage,
      })),
    },
  };
}

/**
 * Generate a BreadcrumbList JSON-LD schema
 */
export function getBreadcrumbSchema(
  items: Array<{ name: string; url: string }>,
  baseUrl: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${baseUrl}${item.url}`,
    })),
  };
}

/**
 * Generate a WebSite JSON-LD schema (for sitelinks search box)
 */
export function getWebSiteSchema(baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SEO_CONFIG.siteName,
    url: baseUrl,
    description: SEO_CONFIG.defaultDescription,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/shop?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * Generate a FAQPage JSON-LD schema (for Google FAQ rich snippets)
 * This is one of the most valuable structured data types for SEO.
 */
export function getFAQPageSchema(
  faqs: Array<{ question: string; answer: string }>
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * Generate an Article JSON-LD schema (for blog/content pages)
 */
export function getArticleSchema(
  article: {
    title: string;
    description: string;
    path: string;
    image?: string;
    datePublished?: string;
    dateModified?: string;
  },
  baseUrl: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    url: `${baseUrl}${article.path}`,
    image: article.image || SEO_CONFIG.defaultImage,
    author: {
      '@type': 'Organization',
      name: SEO_CONFIG.siteName,
    },
    publisher: {
      '@type': 'Organization',
      name: SEO_CONFIG.siteName,
      logo: {
        '@type': 'ImageObject',
        url: SEO_CONFIG.logo,
      },
    },
    datePublished: article.datePublished || '2024-01-01',
    dateModified: article.dateModified || new Date().toISOString().split('T')[0],
  };
}

/**
 * Generate a ContactPage JSON-LD schema
 */
export function getContactPageSchema(baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: `Contact ${SEO_CONFIG.siteName}`,
    description: `Get in touch with ${SEO_CONFIG.siteName}. Email, phone, and location information.`,
    url: `${baseUrl}/contact`,
    mainEntity: {
      '@type': 'Organization',
      name: SEO_CONFIG.siteName,
      telephone: SEO_CONFIG.phone,
      email: SEO_CONFIG.email,
      address: {
        '@type': 'PostalAddress',
        addressLocality: SEO_CONFIG.address.addressLocality,
        addressRegion: SEO_CONFIG.address.addressRegion,
        postalCode: SEO_CONFIG.address.postalCode,
        addressCountry: SEO_CONFIG.address.addressCountry,
      },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: SEO_CONFIG.phone,
        email: SEO_CONFIG.email,
        contactType: 'customer service',
        availableLanguage: 'English',
      },
    },
  };
}

/**
 * Generate a Store JSON-LD schema for the Store Locator page
 */
export function getStoreLocatorSchema(
  stores: Array<{
    name: string;
    address: string;
    city: string;
    state: string;
    zip: string;
    phone: string;
    lat: number;
    lng: number;
  }>,
  baseUrl: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${SEO_CONFIG.siteName} Authorized Retailers`,
    description: `Find authorized ${SEO_CONFIG.siteName} retailers near you.`,
    url: `${baseUrl}/stores`,
    numberOfItems: stores.length,
    itemListElement: stores.map((store, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Store',
        name: store.name,
        address: {
          '@type': 'PostalAddress',
          streetAddress: store.address,
          addressLocality: store.city,
          addressRegion: store.state,
          postalCode: store.zip,
          addressCountry: 'US',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: store.lat,
          longitude: store.lng,
        },
        telephone: store.phone,
      },
    })),
  };
}

/**
 * Generate an Organization JSON-LD schema (enhanced version for brand pages)
 */
export function getOrganizationSchema(baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${baseUrl}/#organization`,
    name: SEO_CONFIG.siteName,
    url: baseUrl,
    logo: SEO_CONFIG.logo,
    description: SEO_CONFIG.defaultDescription,
    telephone: SEO_CONFIG.phone,
    email: SEO_CONFIG.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: SEO_CONFIG.address.addressLocality,
      addressRegion: SEO_CONFIG.address.addressRegion,
      postalCode: SEO_CONFIG.address.postalCode,
      addressCountry: SEO_CONFIG.address.addressCountry,
    },
    sameAs: [
      SEO_CONFIG.social.instagram,
      SEO_CONFIG.social.facebook,
      SEO_CONFIG.social.twitter,
    ],
    foundingLocation: {
      '@type': 'Place',
      name: 'Houston, Texas',
    },
  };
}
