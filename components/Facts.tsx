/** The page's facts for search engines, in their own language (schema.org). Nobody sees them on the page. */
export const Facts = ({ of }: { of: object[] }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': of }).replace(/</g, '\\u003c') }} />
)
