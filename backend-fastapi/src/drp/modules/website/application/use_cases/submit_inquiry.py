from uuid import uuid4

from drp.modules.website.application.dto.inquiry_dto import (
    InquiryResultDTO,
    SubmitInquiryCommand,
)
from drp.modules.website.domain.entities.inquiry import ContactInquiry
from drp.modules.website.domain.interfaces.inquiry_repository import (
    LeadAlertService,
    WebsiteInquiryRepository,
)


class SubmitInquiryUseCase:
    """Coordinate validation, domain creation, persistence, and alert dispatch."""

    def __init__(
        self,
        repository: WebsiteInquiryRepository,
        alert_service: LeadAlertService | None = None,
    ) -> None:
        self._repository = repository
        self._alert_service = alert_service

    async def execute(self, command: SubmitInquiryCommand) -> InquiryResultDTO:
        inquiry = ContactInquiry.create(
            inquiry_id=f"INQ-{uuid4().hex[:16].upper()}",
            name=command.name,
            email=command.email,
            phone=command.phone,
            company=command.company,
            service=command.service,
            budget=command.budget,
            message=command.message,
        )
        saved = await self._repository.save_inquiry(inquiry)
        if self._alert_service is not None:
            await self._alert_service.notify_new_inquiry(saved)
        return InquiryResultDTO(id=saved.id, created_at=saved.created_at)
