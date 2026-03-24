import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SEO_CONFIG } from '@/lib/seo';

interface SEOHeadProps {
  /** Page title — will be appended with " | Webb's Cigars" unless noSuffix is true */
  title?: string;
  /** Meta description for the page */
  description?: string;
  /** Canonical URL path (e.g., "/shop"). Defaults to current pathname. */
  canonicalPath?: string;
  /** OG image URL */
  image?: string;
  /** OG type (default: "website") */
  type?: string;
  /** JSON-LD structured data objects to inject */
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
  /** If true, don't append " | Webb's Cigars" to the title */
  noSuffix?: boolean;
  /** If true, set noindex meta tag */
  noIndex?: boolean;
}

/**
 * SEOHead — Manages document head elements for SEO.
 *
 * Handles:
 * - Page title
 * - Meta description
 * - Canonical URL
 * - Open Graph tags
 * - JSON-LD structured data injection
 *
 * Usage:
 * ```tsx
 * <SEOHead
 *   title="Shop All Cigars"
 *   description="Browse our full collection of hand-rolled 72 ring gauge cigars."
 *   jsonLd={getProductSchema(product, baseUrl)}
 * />
 * ```
 */
export default function SEOHead({
  title,
  description,
  canonicalPath,
  image,
  type = 'website',
  jsonLd,
  noSuffix = false,
  noIndex = false,
}: SEOHeadProps) {
  const location = useLocation();
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  // Determine the canonical path
  const path = canonicalPath ?? location.pathname;
  // Remove trailing slash (except for root)
  const cleanPath = path === '/' ? '/' : path.replace(/\/+$/, '');
  const canonicalUrl = `${baseUrl}${cleanPath}`;

  // Build full title
  const fullTitle = title
    ? noSuffix
      ? title
      : `${title} | ${SEO_CONFIG.siteName}`
    : SEO_CONFIG.defaultTitle;

  const metaDescription = description || SEO_CONFIG.defaultDescription;
  const ogImage = image || SEO_CONFIG.defaultImage;

  useEffect(() => {
    // --- Title ---
    document.title = fullTitle;

    // --- Meta Description ---
    setMetaTag('name', 'description', metaDescription);

    // --- Canonical URL ---
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    // --- Open Graph ---
    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', metaDescription);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', ogImage);
    setMetaTag('property', 'og:type', type);
    setMetaTag('property', 'og:site_name', SEO_CONFIG.siteName);

    // --- Twitter ---
    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', metaDescription);
    setMetaTag('name', 'twitter:image', ogImage);

    // --- NoIndex ---
    if (noIndex) {
      setMetaTag('name', 'robots', 'noindex, nofollow');
    } else {
      removeMetaTag('name', 'robots');
    }

    // --- JSON-LD Structured Data ---
    // Remove previously injected JSON-LD from this component
    const existingScripts = document.querySelectorAll('script[data-seo-head="true"]');
    existingScripts.forEach((s) => s.remove());

    if (jsonLd) {
      const schemas = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      schemas.forEach((schema) => {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-seo-head', 'true');
        script.textContent = JSON.stringify(schema);
        document.head.appendChild(script);
      });
    }

    // Cleanup on unmount
    return () => {
      const scripts = document.querySelectorAll('script[data-seo-head="true"]');
      scripts.forEach((s) => s.remove());
    };
  }, [fullTitle, metaDescription, canonicalUrl, ogImage, type, noIndex, jsonLd]);

  // This component doesn't render anything visible
  return null;
}

// --- Helper functions ---

function setMetaTag(attr: 'name' | 'property', key: string, value: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.content = value;
}

function removeMetaTag(attr: 'name' | 'property', key: string) {
  const tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (tag) tag.remove();
}
