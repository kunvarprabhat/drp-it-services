"""Safe server-side email rendering engine (table-based HTML + plain text).

- No ``eval``, Jinja arbitrary execution, or raw script tags.
- All dynamic variable values are HTML-escaped.
- All URLs are validated (http/https/mailto only; blocks javascript:/data:).
- Custom HTML and rich text are sanitized with an explicit tag/attribute allowlist.
"""

from __future__ import annotations

import html
import re
from html.parser import HTMLParser
from typing import Any
from urllib.parse import urlparse

from drp.core.exceptions import DomainError
from drp.modules.emails.application.services.variable_registry import validate_variables
from drp.modules.emails.domain.entities.email_entities import EmailBrandSettings

SUPPORTED_BLOCK_TYPES = frozenset(
    {
        "heading",
        "paragraph",
        "rich_text",
        "image",
        "company_logo",
        "button",
        "divider",
        "spacer",
        "two_column",
        "social_links",
        "header",
        "footer",
        "custom_html",
    }
)

_ALLOWED_TAGS = frozenset(
    {
        "p",
        "br",
        "strong",
        "b",
        "em",
        "i",
        "u",
        "a",
        "ul",
        "ol",
        "li",
        "h1",
        "h2",
        "h3",
        "span",
        "div",
        "table",
        "tr",
        "td",
    }
)
_ALLOWED_ATTRS: dict[str, frozenset[str]] = {
    "a": frozenset({"href", "title", "target"}),
    "span": frozenset({"style"}),
    "div": frozenset({"style"}),
    "p": frozenset({"style"}),
    "td": frozenset({"style", "align", "valign"}),
    "table": frozenset({"width", "cellpadding", "cellspacing", "border", "role"}),
}
_DANGEROUS_STYLE_RE = re.compile(r"(expression|javascript:|url\s*\()", re.IGNORECASE)
_VAR_SUB_RE = re.compile(r"\{\{\s*([a-zA-Z0-9_.\-]+)\s*\}\}")


def validate_safe_url(url: str | None, *, allow_mailto: bool = True) -> str:
    if not url:
        return "#"
    cleaned = url.strip()
    if cleaned.startswith("{{") and cleaned.endswith("}}"):
        return cleaned
    parsed = urlparse(cleaned)
    allowed_schemes = {"http", "https", "mailto"} if allow_mailto else {"http", "https"}
    if parsed.scheme.lower() not in allowed_schemes:
        raise DomainError(f"Unsafe URL scheme '{parsed.scheme}' is not permitted in emails.")
    return cleaned


class _SanitizingHTMLParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._out: list[str] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t in {"script", "style", "iframe", "object", "embed", "form"}:
            self._skip_depth += 1
            return
        if self._skip_depth or t not in _ALLOWED_TAGS:
            return
        allowed = _ALLOWED_ATTRS.get(t, frozenset())
        safe_attrs: list[str] = []
        for k, v in attrs:
            key = k.lower()
            if key.startswith("on") or key not in allowed or v is None:
                continue
            if key == "href":
                try:
                    val = validate_safe_url(v)
                except DomainError:
                    continue
                safe_attrs.append(f'href="{html.escape(val, quote=True)}"')
            elif key == "style":
                if _DANGEROUS_STYLE_RE.search(v):
                    continue
                safe_attrs.append(f'style="{html.escape(v, quote=True)}"')
            else:
                safe_attrs.append(f'{key}="{html.escape(v, quote=True)}"')
        attr_str = f" {' '.join(safe_attrs)}" if safe_attrs else ""
        self._out.append(f"<{t}{attr_str}>")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in {"script", "style", "iframe", "object", "embed", "form"}:
            self._skip_depth = max(0, self._skip_depth - 1)
            return
        if not self._skip_depth and t in _ALLOWED_TAGS and t != "br":
            self._out.append(f"</{t}>")

    def handle_data(self, data: str) -> None:
        if not self._skip_depth:
            self._out.append(html.escape(data))

    def get_html(self) -> str:
        return "".join(self._out)


def sanitize_html(raw: str) -> str:
    parser = _SanitizingHTMLParser()
    parser.feed(raw)
    parser.close()
    return parser.get_html()


def _substitute_escaped(text: str, context: dict[str, str]) -> str:
    def _repl(match: re.Match[str]) -> str:
        key = match.group(1)
        return html.escape(str(context.get(key, match.group(0))))

    return _VAR_SUB_RE.sub(_repl, text)


def _substitute_plain(text: str, context: dict[str, str]) -> str:
    def _repl(match: re.Match[str]) -> str:
        key = match.group(1)
        return str(context.get(key, match.group(0)))

    return _VAR_SUB_RE.sub(_repl, text)


DEFAULT_WATERMARK_URL = "https://www.drpits.com/drp-logo-mark.png"
DEFAULT_EMAIL_LOGO_URL = "https://www.drpits.com/drp-email-logo.png"


def _effective_brand(
    brand: EmailBrandSettings | None, overrides: dict[str, Any] | None
) -> dict[str, Any]:
    base = {
        "company_name": brand.company_name if brand else "DRP IT Services",
        "logo_url": (
            brand.logo_url if (brand and brand.logo_url) else DEFAULT_EMAIL_LOGO_URL
        ),
        "primary_color": brand.primary_color if brand else "#e8533d",
        "secondary_color": brand.secondary_color if brand else "#263238",
        "background_color": brand.background_color if brand else "#f4f5f7",
        "default_font": brand.default_font if brand else "Arial, Helvetica, sans-serif",
        "footer_text": (
            brand.footer_text
            if brand and brand.footer_text
            else "© DRP IT Services. All rights reserved."
        ),
        "support_email": (
            brand.support_email if brand and brand.support_email else "contactdrpits@gmail.com"
        ),
        "support_phone": brand.support_phone if brand and brand.support_phone else "",
        "website_url": brand.website_url if brand and brand.website_url else "https://www.drpits.com",
        "social_links": dict(brand.social_links) if brand else {},
    }
    if overrides:
        for k, v in overrides.items():
            if k in base and v is not None:
                base[k] = v
    return base


def render_email(
    *,
    category: str,
    subject: str,
    preheader: str | None,
    blocks: list[dict[str, Any]],
    brand: EmailBrandSettings | None = None,
    brand_overrides: dict[str, Any] | None = None,
    context: dict[str, str] | None = None,
    validate_vars: bool = True,
) -> tuple[str, str, str]:
    """Return ``(rendered_subject, rendered_html, plain_text)``."""
    b = _effective_brand(brand, brand_overrides)
    ctx: dict[str, str] = {
        "company_name": str(b["company_name"]),
        "company_logo": str(b["logo_url"] or ""),
        "support_email": str(b["support_email"]),
        "support_phone": str(b["support_phone"]),
        "website_url": str(b["website_url"]),
    }
    if context:
        ctx.update({k: str(v) for k, v in context.items()})

    # Validate variables across subject, preheader, and block payloads
    if validate_vars:
        all_texts = [subject, preheader or ""]
        for blk in blocks:
            for val in blk.values():
                if isinstance(val, str):
                    all_texts.append(val)
        validate_variables(category, *all_texts)

    rendered_subject = _substitute_plain(subject, ctx)
    body_rows: list[str] = []
    plain_lines: list[str] = []
    font = html.escape(str(b["default_font"]), quote=True)
    primary = html.escape(str(b["primary_color"]), quote=True)
    secondary = html.escape(str(b["secondary_color"]), quote=True)
    bg = html.escape(str(b["background_color"]), quote=True)

    for blk in blocks:
        btype = str(blk.get("type", "paragraph")).lower()
        if btype not in SUPPORTED_BLOCK_TYPES:
            raise DomainError(f"Unsupported email block type '{btype}'.")
        pad = int(blk.get("padding", 16))
        align = str(blk.get("align", "left"))
        if align not in {"left", "center", "right"}:
            align = "left"
        color = html.escape(str(blk.get("color", "#1f2937")), quote=True)
        size = int(blk.get("font_size", 15))

        if btype == "heading":
            text_val = str(blk.get("content", ""))
            body_rows.append(
                f'<tr><td style="padding:{pad}px 24px;text-align:{align};'
                f'font-family:{font};font-size:{max(18, size)}px;font-weight:700;color:{color};">'
                f"{_substitute_escaped(text_val, ctx)}</td></tr>"
            )
            plain_lines.append(_substitute_plain(text_val, ctx))
        elif btype == "paragraph":
            text_val = str(blk.get("content", ""))
            body_rows.append(
                f'<tr><td style="padding:{pad}px 24px;text-align:{align};'
                f'font-family:{font};font-size:{size}px;line-height:1.6;color:{color};">'
                f"{_substitute_escaped(text_val, ctx)}</td></tr>"
            )
            plain_lines.append(_substitute_plain(text_val, ctx))
        elif btype in {"rich_text", "custom_html"}:
            safe_fragment = sanitize_html(str(blk.get("content", "")))
            safe_fragment = _substitute_escaped(safe_fragment, ctx)
            body_rows.append(
                f'<tr><td style="padding:{pad}px 24px;text-align:{align};'
                f'font-family:{font};font-size:{size}px;line-height:1.6;color:{color};">'
                f"{safe_fragment}</td></tr>"
            )
            plain_lines.append(re.sub(r"<[^>]+>", "", safe_fragment).strip())
        elif btype == "button":
            label = str(blk.get("label", "Click Here"))
            raw_url = str(blk.get("url", b["website_url"]))
            safe_url = validate_safe_url(raw_url)
            btn_bg = html.escape(str(blk.get("bg_color", primary)), quote=True)
            btn_fg = html.escape(str(blk.get("color", "#ffffff")), quote=True)
            body_rows.append(
                f'<tr><td style="padding:{pad}px 24px;text-align:{align};">'
                f'<a href="{html.escape(_substitute_plain(safe_url, ctx), quote=True)}" '
                f'style="display:inline-block;padding:12px 24px;border-radius:6px;'
                f"background-color:{btn_bg};color:{btn_fg};font-family:{font};"
                f'font-size:{size}px;font-weight:600;text-decoration:none;">'
                f"{_substitute_escaped(label, ctx)}</a></td></tr>"
            )
            plain_lines.append(
                f"{_substitute_plain(label, ctx)}: {_substitute_plain(safe_url, ctx)}"
            )
        elif btype in {"image", "company_logo"}:
            raw_src = str(blk.get("url", b["logo_url"] or ""))
            if raw_src:
                safe_src = validate_safe_url(raw_src, allow_mailto=False)
                alt = html.escape(str(blk.get("alt", b["company_name"])), quote=True)
                width = int(blk.get("width", 180 if btype == "company_logo" else 520))
                body_rows.append(
                    f'<tr><td style="padding:{pad}px 24px;text-align:{align};">'
                    f'<img src="{html.escape(_substitute_plain(safe_src, ctx), quote=True)}" '
                    f'alt="{alt}" width="{width}" style="max-width:100%;height:auto;border:0;"/>'
                    f"</td></tr>"
                )
        elif btype == "divider":
            body_rows.append(
                f'<tr><td style="padding:{pad}px 24px;">'
                f'<hr style="border:0;border-top:1px solid #e5e7eb;margin:0;"/></td></tr>'
            )
            plain_lines.append("---")
        elif btype == "spacer":
            height = max(4, min(120, int(blk.get("height", 20))))
            body_rows.append(
                f'<tr><td style="height:{height}px;line-height:{height}px;">&nbsp;</td></tr>'
            )
        elif btype == "two_column":
            left = _substitute_escaped(str(blk.get("left", "")), ctx)
            right = _substitute_escaped(str(blk.get("right", "")), ctx)
            body_rows.append(
                f'<tr><td style="padding:{pad}px 24px;">'
                f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
                f'<td class="drp-col-stack" width="50%" valign="top" '
                f'style="padding-right:8px;font-family:{font};'
                f'font-size:{size}px;color:{color};">{left}</td>'
                f'<td class="drp-col-stack" width="50%" valign="top" '
                f'style="padding-left:8px;font-family:{font};'
                f'font-size:{size}px;color:{color};">{right}</td>'
                f"</tr></table></td></tr>"
            )
            plain_lines.append(
                f"{_substitute_plain(str(blk.get('left', '')), ctx)} | "
                f"{_substitute_plain(str(blk.get('right', '')), ctx)}"
            )
        elif btype == "social_links":
            links = blk.get("links") or b["social_links"]
            icon_styles: dict[str, tuple[str, str]] = {
                "linkedin": ("#0a66c2", "in"),
                "instagram": ("#e1306c", "ig"),
                "facebook": ("#1877f2", "f"),
                "youtube": ("#ff0000", "&#9654;"),
                "twitter": ("#111827", "&#120143;"),
                "x": ("#111827", "&#120143;"),
                "github": ("#24292f", "gh"),
            }
            rendered_links: list[str] = []
            if isinstance(links, dict):
                for name, raw_href in links.items():
                    safe_href = validate_safe_url(str(raw_href))
                    key = str(name).strip().lower()
                    bg_badge, glyph = icon_styles.get(key, (primary, key[:2].upper()))
                    label = html.escape(str(name).title())
                    rendered_links.append(
                        f'<a href="{html.escape(safe_href, quote=True)}" '
                        f'title="{label}" aria-label="{label}" '
                        f'style="display:inline-block;width:30px;height:30px;line-height:30px;'
                        f'border-radius:50%;background-color:{bg_badge};color:#ffffff;'
                        f'text-align:center;text-decoration:none;font-family:{font};'
                        f'font-size:12px;font-weight:700;margin:0 5px;">{glyph}</a>'
                    )
            if rendered_links:
                body_rows.append(
                    f'<tr><td style="padding:{pad}px 24px;text-align:center;">'
                    f'{"".join(rendered_links)}</td></tr>'
                )
        elif btype == "header":
            title = str(blk.get("content", b["company_name"]))
            body_rows.append(
                f'<tr><td style="padding:20px 24px;background-color:{secondary};color:#ffffff;'
                f'font-family:{font};font-size:18px;font-weight:700;text-align:{align};">'
                f"{_substitute_escaped(title, ctx)}</td></tr>"
            )
            plain_lines.append(_substitute_plain(title, ctx))
        elif btype == "footer":
            ftext = str(blk.get("content", b["footer_text"]))
            site_base = str(b["website_url"]).rstrip("/")
            legal_html = (
                f'<div style="margin-top:8px;font-size:11px;">'
                f'<a href="{html.escape(site_base, quote=True)}/privacy-policy" '
                f'style="color:#6b7280;text-decoration:underline;margin:0 6px;">'
                f"Privacy Policy</a>&bull;"
                f'<a href="{html.escape(site_base, quote=True)}/terms-and-conditions" '
                f'style="color:#6b7280;text-decoration:underline;margin:0 6px;">'
                f"Terms &amp; Conditions</a></div>"
            )
            watermark_html = (
                f'<div style="margin-bottom:8px;text-align:center;">'
                f'<img src="{DEFAULT_WATERMARK_URL}" alt="DRP IT Services" width="28" '
                f'style="display:inline-block;width:28px;height:auto;opacity:0.45;border:0;"/>'
                f"</div>"
            )
            body_rows.append(
                f'<tr><td class="drp-footer" style="padding:16px 24px;background-color:#f9fafb;'
                f'color:#6b7280;font-family:{font};font-size:12px;text-align:center;'
                f'line-height:1.6;">{watermark_html}{_substitute_escaped(ftext, ctx)}'
                f"{legal_html}</td></tr>"
            )
            plain_lines.append(_substitute_plain(ftext, ctx))

    preheader_html = (
        f'<div style="display:none;max-height:0;overflow:hidden;">'
        f"{_substitute_escaped(preheader, ctx)}</div>"
        if preheader
        else ""
    )
    responsive_css = (
        "<style>"
        "@media only screen and (max-width:600px){"
        ".drp-email-container{width:100%!important;border-radius:0!important;}"
        ".drp-col-stack{display:block!important;width:100%!important;"
        "padding-left:0!important;padding-right:0!important;padding-bottom:12px!important;}"
        "}"
        "@media (prefers-color-scheme:dark){"
        "body{background-color:#0f172a!important;}"
        ".drp-email-container{background-color:#1e293b!important;border-color:#334155!important;}"
        ".drp-footer{background-color:#0f172a!important;color:#cbd5e1!important;}"
        "}"
        "</style>"
    )
    full_html = (
        '<!DOCTYPE html><html><head><meta charset="utf-8"/>'
        '<meta name="viewport" content="width=device-width,initial-scale=1"/>'
        '<meta name="color-scheme" content="light dark"/>'
        '<meta name="supported-color-schemes" content="light dark"/>'
        f"{responsive_css}</head>"
        f'<body style="margin:0;padding:24px 0;background-color:{bg};">'
        f"{preheader_html}"
        '<table role="presentation" class="drp-email-container" width="600" '
        'cellpadding="0" cellspacing="0" '
        'style="margin:0 auto;max-width:600px;width:100%;background-color:#ffffff;'
        f"background-image:url('{DEFAULT_WATERMARK_URL}');background-repeat:no-repeat;"
        'background-position:center center;background-size:220px auto;'
        'border-radius:8px;overflow:hidden;border:1px solid #e5e7eb;">'
        f"{''.join(body_rows)}"
        "</table></body></html>"
    )
    plain_text = "\n\n".join(line for line in plain_lines if line)
    return rendered_subject, full_html, plain_text
