# Job-source feasibility matrix

**Checked:** 2026-11-30. A category marked “investigate” is not authorization to scrape.

| Source | Authorized route established in Phase 00? | Initial disposition | Evidence / open work |
|---|---|---|---|
| LinkedIn | No general public job-search API access verified; official Talent APIs are approval-restricted | No automated collection absent written authorization; user-submitted links or user-authorized email alert parsing only | [LinkedIn Job Postings API](https://learn.microsoft.com/en-us/linkedin/talent/job-postings/api/overview?view=li-lts-2026-04), [LinkedIn Jobs Terms](https://www.linkedin.com/legal/jobs-terms-conditions) |
| ITviec | No official API/RSS/email-alert permission verified | Manual link import pending terms review | No authoritative access documentation established in this pass |
| TopCV | No official API/RSS/email-alert permission verified | Manual link import pending terms review | No authoritative access documentation established in this pass |
| VietnamWorks | No official API/RSS/email-alert permission verified | Manual link import pending terms review | No authoritative access documentation established in this pass |
| TopDev | No official API/RSS/email-alert permission verified | Manual link import pending terms review | No authoritative access documentation established in this pass |
| Indeed | No generally available job-search API for new integrations verified; legacy Publisher API is deprecated | Manual link import / authorized alerts only | [Indeed Partner Docs](https://docs.indeed.com/) (current partner APIs are not evidence of job-search permission) |
| Glints | No official API/RSS/email-alert permission verified | Manual link import pending terms review | No authoritative access documentation established in this pass |
| CareerViet | No official API/RSS/email-alert permission verified | Manual link import pending terms review | No authoritative access documentation established in this pass |
| Facebook Groups | No authorized group-job ingestion route verified | Manual user-submitted links; no scraping or automation | [Meta Platform Terms](https://developers.facebook.com/terms/) |
| Company career sites | Site-specific APIs/feeds vary; none inventoried yet | Prioritize public ATS feeds/documented APIs and official RSS after per-site permission review | Requires an allowlisted site-by-site source audit |

## Decision

Do not implement collectors in Phase 00. Prefer documented APIs, RSS, authorized alerts, and user-submitted links. For each adapter, verify terms, redistribution, authentication, rate limits, and data retention before enabling it. Missing evidence is not permission.
