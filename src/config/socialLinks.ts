// ============================================================
// Webb's Cigars — Social Media Configuration
// Update URLs here and they'll reflect across the entire site
// (Footer, Contact Page, and anywhere else they're used)
// ============================================================

export interface SocialLink {
  name: string;
  url: string;
  /** The SVG icon path(s) rendered inside a 24×24 viewBox */
  iconPath: string;
  /** Optional second path for compound icons (e.g. X/Twitter) */
  iconPath2?: string;
  ariaLabel: string;
}

const socialLinks: SocialLink[] = [
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/webbscigars',
    iconPath:
      'M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5ZM12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 1.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm4.75-2.25a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5Z',
    ariaLabel: "Follow Webb's Cigars on Instagram",
  },
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/webbscigars',
    iconPath:
      'M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12Z',
    ariaLabel: "Follow Webb's Cigars on Facebook",
  },
  {
    name: 'X',
    url: 'https://x.com/webbscigars',
    iconPath:
      'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z',
    ariaLabel: "Follow Webb's Cigars on X (Twitter)",
  },
];

export default socialLinks;
