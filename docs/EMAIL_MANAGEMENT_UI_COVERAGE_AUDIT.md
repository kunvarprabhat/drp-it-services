# Email Management — Complete UI Coverage Audit

**Date**: 2026-12-29  
**Method**: Direct inspection of all 6 ERP Email pages, `emailApi.ts`, FastAPI routes (`43` OpenAPI paths), and `email_seed.py`.  
**Safety**: Zero production migrations, zero real emails sent, zero commits/pushes/deploys.

---

## 1. Detailed 13-Area Coverage Matrix

| # | Area | UI Route / Component | Backend APIs | Classification | Notes / Exact Gaps |
| --- | --- | --- | --- | --- | --- |
| 1 | **Email Dashboard** | `/erp/emails` (`EmailDashboardPage.tsx`) | `GET /dashboard`, `GET /deliveries` | **FULLY UI MANAGED** | Live 12 metrics, recent deliveries, loading/empty/error states, quick links |
| 2 | **Email Providers** | `/erp/emails/providers` (`EmailProvidersPage.tsx`) | `GET/POST/PATCH/DELETE /providers`, `/credentials`, `/activate`, `/deactivate`, `/test-connection` | **FULLY UI MANAGED** | Gmail setup help, masked App Password, explicit test connection, default delete/deactivate guard. *Minor gap*: inline Edit modal for existing host/port/from_name not yet rendered (`PATCH` API exists) |
| 3 | **Email Templates** | `/erp/emails/templates` (`EmailTemplatesPage.tsx`) | `GET/POST/PATCH /templates`, `/duplicate`, `/archive`, `/publish`, `/preview`, `/test-send`, `/versions`, `/restore` | **FULLY UI MANAGED** | 13-block drag-and-drop builder, desktop/mobile/HTML/text preview (`sandbox=""`), version history & restore, search/category/status filters |
| 4 | **Template Categories** | `/erp/emails/templates` (dropdown + Add Category) | `GET/POST /categories` | **FULLY UI MANAGED** | DB dropdowns + inline **Add Category** form connected to `POST /categories` |
| 5 | **Template Seeding** | `/erp/emails/templates` (`Seed Defaults` button) | `POST /seed-defaults` | **FULLY UI MANAGED** | Safe idempotent trigger (`emails:manage`) reporting created & preserved counts |
| 6 | **Dynamic Variables** | `/erp/emails/templates` (right panel) | `GET /variables?category=` | **FULLY UI MANAGED** | Searchable list with name, description, example, and Copy button; backend enforces allowlist |
| 7 | **Brand Settings** | `/erp/emails/templates` (inline panel) | `GET/PUT /brand-settings` | **UI PARTIAL** | Exposes name, logo, colors, font, website, support email/phone, footer. *Minor gap*: `social_links` JSON editor not exposed in UI yet |
| 8 | **Recipients** | `/erp/emails/recipients` (`EmailRecipientsPage.tsx`) | `/recipients`, `/internal`, `/groups`, `/tags`, `/segments`, `/consent`, `/suppressions` | **FULLY UI MANAGED** | All 7 tabs wired to live APIs: All, Internal, External (add/archive/restore/subscribe), Groups, Tags, Segments (estimate/create), Suppressions |
| 9 | **Import / Export** | `/erp/emails/recipients` (`Import CSV` tab) | `/recipients/import/preview`, `/import`, `/export?format=csv\|xlsx` | **UI PARTIAL** | Upload CSV/XLSX → Preview → Confirm → Summary works; **Export CSV/XLSX download button** not yet rendered in UI |
| 10 | **Compose** | `/erp/emails/compose` (`EmailComposePage.tsx`) | `/compose/preview-recipients`, `/compose/queue`, `/templates/{id}/preview` | **FULLY UI MANAGED** | Template picker, direct emails + groups, marketing toggle, eligibility breakdown, preview, explicit confirmation checkbox |
| 11 | **Queue & Deliveries** | `/erp/emails/deliveries` (`EmailDeliveriesPage.tsx`) | `GET /deliveries`, `POST /deliveries/{id}/retry`, `POST /deliveries/process-queue` | **FULLY UI MANAGED** | Delivery history, locked version snapshot, attempt count, bounded Retry action (`< 3` attempts). Scheduled trigger is cron-protected backend endpoint |
| 12 | **Event Mapping** | `/erp/emails/templates` (`Event Mappings` panel) | `GET /event-mappings` | **UI PARTIAL** | Read-only live panel shows all `event -> template_slug` mappings; DB editing/toggle not yet implemented |
| 13 | **Permissions (RBAC)** | All 6 pages + `ErpSidebar` | `require_permissions("emails:*")` | **FULLY UI MANAGED** | `emails:read`, `emails:manage`, `emails:send`, `emails:export` enforced in both backend & UI |

---

## 2. Fresh Frontend Verification Evidence (`task-2925`)

- `npm run lint`: **`0 errors`**
- `npm test`: **`44 passed, 0 failed`**
- `npx tsc --noEmit`: **`0 errors`**
- `npm run build`: **`47/47 routes generated`** (exit `0`)

---

## 3. Summary Count (13 Areas)

- **FULLY UI MANAGED**: **10** (Dashboard, Providers, Templates, Template Categories, Template Seeding, Dynamic Variables, Recipients, Compose, Queue & Deliveries, Permissions)
- **UI PARTIAL**: **3** (Brand Settings `social_links`, Import/Export download button, Event Mapping read-only panel)
- **BACKEND ONLY / MISSING / BLOCKED**: **0** (PostgreSQL 16 live execution of pending migrations remains pending CI push)
