/**
 * The privacy policy, word for word from the client's main site:
 * https://www.constructionowners.com/privacy-policy (US) and
 * https://www.constructionowners.com/ca/privacy-policy (Canada), copied 2026-12-16.
 * Both pages had the same text then; each site keeps its own copy here so they can
 * differ later. Shown at /privacy-policy and /ca/privacy-policy
 * (src/app/(frontend)/[locale]/privacy-policy). Don't reword: edit only to follow a
 * change on the main site.
 */
import type { Locale } from '@/lib/locales'

/** A piece of a paragraph: plain text, bold text, or a link. */
export type PolicyInline = string | { strong: string } | { text: string; href: string }

export type PolicyBlock = { h2: string } | { p: PolicyInline[] }

export interface PrivacyPolicy {
  title: string
  /** The line under the title. */
  effective: string
  blocks: PolicyBlock[]
}

const US_POLICY: PrivacyPolicy = {
  title: 'Privacy Policy',
  effective: 'Effective Date: Oct 31, 2023',
  blocks: [
    {
      p: [
        'At ConstructionOwners.club, we take your privacy seriously. This Privacy Policy outlines our practices concerning the collection, use, and protection of your personal information. By using our website, you agree to the terms outlined in this policy.',
      ],
    },
    { h2: '1. Information We Collect' },
    { p: ['We may collect the following types of information:'] },
    {
      p: [
        { strong: '1.1. Personal Information:' },
        ' When you visit our website or interact with our services, we may collect personal information, including but not limited to your name, email address, and any other information you voluntarily provide.',
      ],
    },
    {
      p: [
        { strong: '1.2. Usage Information:' },
        ' We may collect non-personal information about how you use our website, such as your IP address, browser type, and device information.',
      ],
    },
    { h2: '2. How We Use Your Information' },
    { p: ['We use the collected information for the following purposes:'] },
    {
      p: [
        { strong: '2.1. To Provide Services:' },
        ' We use your personal information to provide you with access to our website, deliver newsletters, and respond to your inquiries.',
      ],
    },
    {
      p: [
        { strong: '2.2. Improvement of Services:' },
        ' We may use usage information to analyze and improve our website and services.',
      ],
    },
    { h2: '3. Sharing Your Information' },
    {
      p: [
        'We do not sell, trade, or rent your personal information to third parties. We may share your information in the following limited circumstances:',
      ],
    },
    {
      p: [
        { strong: '3.1. Service Providers:' },
        ' We may share your information with trusted third-party service providers who assist us in operating our website and services. These service providers are obligated to keep your information confidential.',
      ],
    },
    {
      p: [
        { strong: '3.2. Legal Compliance:' },
        ' We may disclose your information if required by law or if we believe that such action is necessary to comply with a legal process, protect our rights, or ensure the safety and security of our website and users.',
      ],
    },
    { h2: '4. Cookies and Tracking Technologies' },
    {
      p: [
        'Our website may use cookies and other tracking technologies to collect information about your usage. You can manage your preferences related to these technologies through your browser settings.',
      ],
    },
    { h2: '5. Third-Party Links' },
    {
      p: [
        'Our website contains links to third-party websites or services. We are not responsible for the privacy practices or content of these third-party websites. We recommend that you review the privacy policies of these websites.',
      ],
    },
    { h2: '6. Data Security' },
    {
      p: [
        'We take reasonable measures to protect your personal information from unauthorized access, disclosure, or alteration. However, no method of data transmission over the Internet is entirely secure, and we cannot guarantee the absolute security of your information.',
      ],
    },
    { h2: "7. Children's Privacy" },
    {
      p: [
        'Our website is not intended for individuals under the age of 13. We do not knowingly collect personal information from children. If you believe that a child has provided us with their personal information, please contact us, and we will take appropriate action.',
      ],
    },
    { h2: '8. Changes to this Privacy Policy' },
    {
      p: [
        'We may update this Privacy Policy from time to time to reflect changes in our practices. Any updates will be posted on this page with a revised effective date.',
      ],
    },
    { h2: '9. Contact Information' },
    {
      p: [
        'If you have any questions or concerns about this Privacy Policy or your personal information, please contact us at ',
        { text: 'info@constructionowners.com.', href: 'mailto:info@constructionowners.com' },
      ],
    },
  ],
}

/** Canada: the same text as the US page on 2026-12-16 (constructionowners.com/ca/privacy-policy). */
const CA_POLICY: PrivacyPolicy = US_POLICY

export const PRIVACY_POLICY: Record<Locale, PrivacyPolicy> = { us: US_POLICY, ca: CA_POLICY }
