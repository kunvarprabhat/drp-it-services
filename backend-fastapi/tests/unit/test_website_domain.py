import asyncio

from drp.modules.website.application.dto.inquiry_dto import SubmitInquiryCommand
from drp.modules.website.application.use_cases.submit_inquiry import SubmitInquiryUseCase
from drp.modules.website.infrastructure.repositories.inquiry_repository import (
    InMemoryWebsiteRepository,
)


def test_submit_inquiry_use_case_persists_normalized_entity():
    repo = InMemoryWebsiteRepository()
    use_case = SubmitInquiryUseCase(repository=repo, alert_service=None)

    result = asyncio.run(
        use_case.execute(
            SubmitInquiryCommand(
                name="  Priya Sharma  ",
                email="PRIYA@Company.COM ",
                phone=" +91 98765 43210 ",
                company="  ",
                service="Custom Portal",
                budget="₹70k–₹2L",
                message="  Need an employee attendance portal.  ",
            )
        )
    )

    assert result.id.startswith("INQ-")
    assert len(repo._inquiries) == 1
    saved = repo._inquiries[0]
    assert saved.name == "Priya Sharma"
    assert saved.email == "priya@company.com"
    assert saved.company is None
    assert saved.message == "Need an employee attendance portal."
