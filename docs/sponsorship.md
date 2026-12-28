# NYC 2027 sponsorship information

- Vietnamese: `/tai-tro`
- English: `/en/tai-tro`
- Prospectus: `/documents/nyc2027-sponsorship.pdf`

This is an information and contact page. Registration enquiries go directly to the sponsorship team through `tel:0983873082` (Nguyễn Hoàng Hiệp); there is no lead database, payment flow or automatic registration confirmation. The homepage includes navigation, a sponsorship callout and a footer link.

The five packages and the online/on-site benefit matrices follow the three supplied posters, checked against pages 12–14 of the supplied updated prospectus. Page 20 confirms the sponsorship contact and the general contact (Đỗ Diệu Linh, 0941 752 949). Do not present the single Diamond partnership as live availability.

The original 20-page PDF was moved, without content changes, from the repository root into `public/documents/nyc2027-sponsorship.pdf`. It is 11,895,358 bytes. The preview WebP is a rendering of its cover. Source documents are Vietnamese; the English page translates the same package information and labels the prospectus as Vietnamese.

`src/lib/sponsorship.ts` holds package values, ticket allocations, benefits and links. Public chatbot context points to the new page and separates sponsorship from attendee ticket quotes. The Facebook reference remains linked on the page; the tool could not retrieve its content, so it was not used to invent additional details.

No database migration or new environment variable is required. Validate with `pnpm test`, `pnpm typecheck`, `pnpm build`; smoke-check both routes, the PDF response, the download link and contact anchors. Benefit tables scroll horizontally on smaller screens, retain the benefit labels, and have accessible captions and keyboard focus.
