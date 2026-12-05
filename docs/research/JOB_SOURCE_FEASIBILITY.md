# Job-source feasibility — V3

**Checked:** 2026-11-30. Source access is not implied by this inventory. No
collector was run. Gmail/email integration is out of scope.

| Source | V3 disposition | Evidence still required |
|---|---|---|
| LinkedIn | No scraping or automated collection without specific authorization. User-submitted URLs can be stored. LinkedIn docs MCP supports documentation lookup only, not user-account access. | API product/access approval, terms, permitted fields, retention and quotas. |
| ITviec, TopCV, VietnamWorks, TopDev, Glints, CareerViet | No verified API/RSS route in current repo; manual links only pending terms review. | Official API/feed, terms/robots, rate limits, reuse/retention rights. |
| Indeed | Manual link only pending current partner/API authorization. | New integration eligibility, applicable API and terms. |
| Facebook Groups | No group scraping/automation. User may submit a link. | Platform permission and allowed access if later pursued. |
| Company career sites | Prioritize official ATS endpoints/feeds per company; no blanket site crawling. | Site-specific API/RSS, terms, robots, rate limits, attribution and data license. |

Define a Source Adapter only after recording access method, official API/RSS,
terms, auth, quotas, free limits, completeness, retention, verification date
and status. Preserve original URLs; do not bypass anti-bot controls or
authentication. User-submitted links are not authorization to crawl a page.

**Conclusion:** Job Hunter's source breadth and 30-minute target are not yet
feasible claims. Start only with one explicitly documented, permitted source or
manual link workflow after Phase 03 authorization.

Reference: [LinkedIn Job Postings API](https://learn.microsoft.com/en-us/linkedin/talent/job-postings/api/overview)
and [LinkedIn Jobs Terms](https://www.linkedin.com/legal/jobs-terms-conditions).
