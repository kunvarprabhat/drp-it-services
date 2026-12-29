"""Unit tests for all 13 visual email builder blocks, sanitization, and serialization."""

import pytest

from drp.core.exceptions import DomainError
from drp.modules.emails.application.services.template_renderer import (
    SUPPORTED_BLOCK_TYPES,
    render_email,
    sanitize_html,
)


def test_all_13_blocks_render_html_and_plain_text():
    blocks = [
        {"type": "header", "content": "{{company_name}}"},
        {"type": "company_logo", "url": "https://www.drpits.com/logo.png", "alt": "DRP"},
        {"type": "heading", "content": "Hello {{recipient_name}}", "font_size": 24},
        {"type": "paragraph", "content": "Welcome aboard."},
        {"type": "rich_text", "content": "<p><strong>Bold</strong> info</p>"},
        {"type": "image", "url": "https://www.drpits.com/banner.png", "alt": "Banner"},
        {"type": "button", "label": "Sign In", "url": "https://www.drpits.com/erp/login"},
        {"type": "divider"},
        {"type": "spacer", "height": 20},
        {"type": "two_column", "left": "Left Col", "right": "Right Col"},
        {"type": "social_links", "links": {"website": "https://www.drpits.com"}},
        {"type": "custom_html", "content": "<div>Safe<script>evil()</script></div>"},
        {"type": "footer", "content": "Support: {{support_email}}"},
    ]
    assert {b["type"] for b in blocks} == SUPPORTED_BLOCK_TYPES

    subj, html_body, plain = render_email(
        category="general",
        subject="Welcome {{recipient_name}}",
        preheader="Quick intro",
        blocks=blocks,
        context={"recipient_name": "<Alice>"},
    )
    assert subj == "Welcome <Alice>"
    assert "&lt;Alice&gt;" in html_body
    assert "<script>" not in html_body
    assert "evil()" not in html_body
    assert "Left Col" in html_body and "Right Col" in html_body
    assert "Sign In" in plain


def test_sanitize_html_strips_event_handlers_and_js_urls():
    raw = (
        '<a href="javascript:alert(1)" onclick="steal()">Bad</a>'
        '<img src=x onerror="alert(2)">'
        '<iframe src="https://evil.example"></iframe>'
        '<a href="https://www.drpits.com">Good</a>'
    )
    cleaned = sanitize_html(raw)
    assert "javascript:" not in cleaned.lower()
    assert "onclick" not in cleaned.lower()
    assert "onerror" not in cleaned.lower()
    assert "<iframe" not in cleaned.lower()
    assert 'href="https://www.drpits.com"' in cleaned


def test_unsupported_block_type_rejected():
    with pytest.raises(DomainError, match="Unsupported email block type"):
        render_email(
            category="general",
            subject="Test",
            preheader=None,
            blocks=[{"type": "script_tag", "content": "alert(1)"}],
        )
