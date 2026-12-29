"""Unit tests for Email Variables Registry and Brand Settings inheritance/overrides."""

from datetime import UTC, datetime
from uuid import uuid4

import pytest

from drp.core.exceptions import DomainError
from drp.modules.emails.application.services.template_renderer import render_email
from drp.modules.emails.application.services.variable_registry import (
    get_allowed_variables,
    validate_variables,
)
from drp.modules.emails.domain.entities.email_entities import EmailBrandSettings


def test_variable_registry_includes_website_url_and_blocks_unknown():
    names = {v.name for v in get_allowed_variables("general")}
    assert "website_url" in names
    assert "company_name" in names
    assert "support_email" in names
    assert "reset_password_url" not in names  # restricted to password_reset/account_setup

    with pytest.raises(DomainError, match="Unknown or disallowed"):
        validate_variables("general", "Hi {{reset_password_url}}")

    with pytest.raises(DomainError, match="Unknown or disallowed"):
        validate_variables("welcome", "Token: {{jwt_secret_key}}")


def test_brand_settings_inheritance_and_per_template_override():
    brand = EmailBrandSettings(
        id=uuid4(),
        company_name="DRP IT Services",
        logo_url="https://www.drpits.com/logo.png",
        primary_color="#112233",
        secondary_color="#263238",
        background_color="#f4f5f7",
        default_font="Arial, sans-serif",
        footer_text="Default Footer",
        website_url="https://www.drpits.com",
        support_email="contactdrpits@gmail.com",
        support_phone="+91-0000000000",
        social_links={},
        updated_at=datetime.now(UTC),
    )

    _s1, html1, _p1 = render_email(
        category="general",
        subject="Notice from {{company_name}}",
        preheader=None,
        blocks=[
            {"type": "button", "label": "Visit", "url": "{{website_url}}"},
            {"type": "footer"},
        ],
        brand=brand,
    )
    assert "#112233" in html1
    assert "Default Footer" in html1
    assert "https://www.drpits.com" in html1

    # Override primary color and footer text for a single template
    _s2, html2, _p2 = render_email(
        category="general",
        subject="Override",
        preheader=None,
        blocks=[
            {"type": "button", "label": "Visit", "url": "{{website_url}}"},
            {"type": "footer"},
        ],
        brand=brand,
        brand_overrides={"primary_color": "#e8533d", "footer_text": "Custom Footer"},
    )
    assert "#e8533d" in html2
    assert "Custom Footer" in html2
