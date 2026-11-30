# Terminal portfolio workspace

The visitor can read the public portfolio through ordinary URLs, browse case studies through the Explorer, or use Quick Open to search by project and skill. The mobile header offers Browse and Search. The four most recently opened reading documents are available as tabs for the current browser session. Lab tool routes keep their own URL and state lifecycle.

## Current routes

| Route | Surface and states |
| --- | --- |
| `/` | Overview, résumé, selected work, and a delivery trace that uses sample data |
| `/work` | Project directory |
| `/experience` | Professional profile, current and past roles, technical practice, education |
| `/writing` | Topic filters, external articles, and empty results |
| `/about` | Profile and contact |
| `/lab` | Public sandbox, experiment directory, sign-in and usage state |
| `/work/user-story-evaluator` | Requirements review case study and approved-access demo link |
| `/work/enterprise-knowledge-base` | Proposed retrieval architecture informed by a client proof of concept |
| `/work/commerce-release` | Fictional commerce case study and public sandbox link |
| `/work/ai-document-generator` | Shipped extension and external source |
| `/work/context-graph` | Public graph prototype and interactive Lab link |
| `/work/neural-test-signal-classifier` | Illustrative scoring prototype and public simulation link |
| `/work/quality-digital-twin` | Fictional delivery system prototype and public simulation link |
| `/lab/commerce-release` | Public sandbox, failure reproduction, fix verification, optional live analysis |
| `/lab/context-graph` | Public graph and inspector, with approval required for live assistant calls |
| `/lab/context-graph/entity?entity=…` | Direct entity record, with a missing-record view for invalid or absent IDs |
| `/lab/neural-test-signal-classifier` | Public simulation with editable signals and computed results |
| `/lab/quality-digital-twin` | Public sample scenarios, local what-if changes, optional AI based on configuration |
| `/lab/user-story-analyzer` | Deterministic scoring and results with usage governed by approved access |
| `/login` | Google sign-in, access request, status, and sign-out controls |
| `/auth/callback` | Completing sign-in, redirects, and sign-in failure |
| `/settings` | Access-dependent settings, model defaults, and owner controls |
| `/404.html` | Recovery links and workspace navigation |

The [workspace route data](../site-v2/src/data/portfolio.ts), Astro project collection, and [Terminal browser tests](../site-v2/tests/terminal.spec.ts) cover the current route set. The older [Terminal design gallery](terminal-design-2026-09-15/README.md) records the original 18-view design.

## Lab state coverage

Public outputs and authored examples are usable while signed out. The access-aware surfaces handle signed out, pending, approved, denied or revoked, paused, and exhausted allowances. The graph has separate dataset, entity, model and assistant states. The stateful tools keep their existing input, running, result, error and retry flows. Browse and Quick Open can be opened and dismissed on a tool page without replacing its content.

## Public sharing

The homepage and the three featured case studies have dedicated social cards. The public overview and résumé identify Object Edge as the employer and describe the solutions architecture work. The dated employment history keeps the SDET title. The portfolio examples use their case-study evidence and their stated release or prototype status.
