# Visual Drag-and-Drop Email Template Builder — Report (Step 5)

**Date**: 2026-12-29  
**Status**: Complete and verified locally.  
**Commits / Pushes / Deploys / Prod Migrations**: None.

---

## 1. Visual Builder Implementation (`EmailTemplatesPage.tsx`)

- **Drag-and-Drop**: Native HTML5 drag-and-drop (zero extra bundle dependency, full React 19 / Next.js 16 Turbopack compatibility):
  - Drag blocks from the **Left palette** directly into the **Center canvas**.
  - Drag existing blocks on the **Center canvas** directly onto one another to **reorder**.
  - Also supports click-to-add, `↑` / `↓` reorder, duplicate (`⧉`), and delete (`×`).
- **All 13 Blocks Supported**: `heading`, `paragraph`, `rich_text`, `image`, `company_logo`, `button`, `divider`, `spacer`, `two_column`, `social_links`, `header`, `footer`, `custom_html`.
- **Right Properties Panel**: Content editing, two-column `left`/`right`, button/image URL, spacer height, alignment, padding, font size, text color picker, button background color picker, and category-scoped variable copy panel.
- **Top Bar**: Template name, category, subject, Save Draft, Preview, Publish.
- **Previews**: Desktop (`100%`), Mobile (`375px`), Rendered HTML (`<pre>`), and Plain Text (`<pre>`), with email HTML rendered inside `<iframe sandbox="" srcDoc={...} />`.
- **Persistence**: Saved via `POST/PATCH /api/v1/email/templates` (no `localStorage` permanent storage).

---

## 2. Backend Rendering & Security

- `template_renderer.py` generates email-client-compatible table-based HTML + plain text for all 13 blocks.
- Strict allowlist sanitization (`sanitize_html`) strips `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `on*` event handlers, dangerous CSS `url()`/`expression()`, and `javascript:`/`data:` URLs.
- All dynamic variables are HTML-escaped on substitution.
- Unsupported block types raise `DomainError` (`422`).

---

## 3. Tests Added

- `backend-fastapi/tests/unit/test_email_renderer.py`:
  - `test_all_13_blocks_render_html_and_plain_text`
  - `test_sanitize_html_strips_event_handlers_and_js_urls`
  - `test_unsupported_block_type_rejected`
