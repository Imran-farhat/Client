import { Helmet } from 'react-helmet-async'
import {
  SITE_URL,
  ORG_NAME_TAMIL,
  ORG_NAME_ENGLISH,
  ORG_EMAIL,
  ORG_PHONES,
} from '../config/constants'

const orgJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: ORG_NAME_TAMIL,
  alternateName: [ORG_NAME_ENGLISH, 'Welding Professionals Welfare Association', 'TIWTN'],
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  email: ORG_EMAIL,
  telephone: ORG_PHONES.map((p) => p.replace(/\s+/g, '-')),
  address: {
    '@type': 'PostalAddress',
    streetAddress: '133/34, 1A, 1A Bengaluru Highway',
    addressLocality: 'Chennai',
    addressRegion: 'Tamil Nadu',
    postalCode: '600124',
    addressCountry: 'IN',
  },
  contactPoint: ORG_PHONES.map((p) => ({
    '@type': 'ContactPoint',
    telephone: p.replace(/\s+/g, '-'),
    contactType: 'membership and ID card inquiries',
    email: ORG_EMAIL,
    areaServed: 'IN',
    availableLanguage: ['Tamil', 'English'],
  })),
  sameAs: [
    'https://www.facebook.com/profile.php?id=61590281134558',
    'https://www.instagram.com/thenindiawelding/',
    'https://www.youtube.com/channel/UCdrEkD6M6zJtFUtvRoYgDDw',
  ],
}

const SEO = ({ title, description, url }) => (
  <Helmet>
    <title>{title} | தென்னிந்திய வெல்டிங் தொழிலாளர்கள் நலச்சங்கம்</title>
    <meta name="description" content={description} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:type" content="website" />
    <meta property="og:url" content={`${SITE_URL}${url}`} />
    <meta name="theme-color" content="#FF6B00" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" content={`${SITE_URL}${url}`} />
    <script type="application/ld+json">{JSON.stringify(orgJsonLd)}</script>
  </Helmet>
)

export default SEO
