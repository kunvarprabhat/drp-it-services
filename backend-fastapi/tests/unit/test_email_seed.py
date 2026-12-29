"""Unit tests for idempotent Gmail provider & 16 system email template seeding."""

from __future__ import annotations

import asyncio
from dataclasses import replace

from drp.modules.emails.infrastructure.repositories.email_repository import (
    InMemoryEmailRepository,
)
from drp.modules.emails.infrastructure.seed.email_seed import (
    DEFAULT_SYSTEM_TEMPLATES,
    GMAIL_DEFAULT_EMAIL,
    seed_email_defaults,
)
from drp.shared.database.uow import InMemoryUnitOfWork


def test_gmail_provider_and_16_templates_seed_is_idempotent():
    repo = InMemoryEmailRepository()
    uow = InMemoryUnitOfWork()

    async def _run():
        # First seed creates Gmail (inactive, no password) + 30 system templates
        res1 = await seed_email_defaults(repo, uow)
        assert res1["providers_created"] == 1
        assert res1["templates_created"] == len(DEFAULT_SYSTEM_TEMPLATES)
        assert res1["templates_created"] == 32
        assert res1["templates_preserved"] == 0

        providers = await repo.list_providers()
        assert len(providers) == 1
        gmail = providers[0]
        assert gmail.name == "Gmail"
        assert gmail.smtp_host == "smtp.gmail.com"
        assert gmail.smtp_port == 587
        assert gmail.encryption_mode == "STARTTLS"
        assert gmail.from_email == GMAIL_DEFAULT_EMAIL
        assert gmail.password_encrypted is None
        assert gmail.is_active is False
        assert gmail.is_default is False

        templates = await repo.list_templates()
        expected_slugs = {spec["slug"] for spec in DEFAULT_SYSTEM_TEMPLATES}
        assert {t.slug for t in templates} == expected_slugs
        assert all(t.is_system_template for t in templates)

        # Simulate user configuring password & customizing one template
        await repo.save_provider(
            replace(gmail, password_encrypted="fernet-ciphertext-stub", is_active=True)
        )
        welcome = await repo.get_template_by_slug("welcome")
        assert welcome is not None
        await repo.save_template(replace(welcome, subject="CUSTOM SUBJECT"))

        # Second seed creates ZERO duplicates and preserves password + custom template
        res2 = await seed_email_defaults(repo, uow)
        assert res2["providers_created"] == 0
        assert res2["templates_created"] == 0
        assert res2["templates_preserved"] == 32

        gmail_after = (await repo.list_providers())[0]
        assert gmail_after.password_encrypted == "fernet-ciphertext-stub"
        assert gmail_after.is_active is True

        welcome_after = await repo.get_template_by_slug("welcome")
        assert welcome_after is not None
        assert welcome_after.subject == "CUSTOM SUBJECT"

    asyncio.run(_run())
