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
from drp.shared.database.uow import InMemoryUnitOfWork, UnitOfWork
from drp.shared.tasks.dispatcher import TaskDispatcher


class SubmitInquiryUseCase:
    """Coordinate validation, domain creation, persistence, and alert dispatch."""

    def __init__(
        self,
        repository: WebsiteInquiryRepository,
        alert_service: LeadAlertService | None = None,
        uow: UnitOfWork | None = None,
        task_dispatcher: TaskDispatcher | None = None,
    ) -> None:
        self._repository = repository
        self._alert_service = alert_service
        self._uow = uow or InMemoryUnitOfWork()
        self._task_dispatcher = task_dispatcher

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
        async with self._uow:
            saved = await self._repository.save_inquiry(inquiry)
            await self._uow.commit()

        if self._alert_service is not None:
            if self._task_dispatcher is not None:
                self._task_dispatcher.dispatch(self._alert_service.notify_new_inquiry, saved)
            else:
                await self._alert_service.notify_new_inquiry(saved)
        return InquiryResultDTO(id=saved.id, created_at=saved.created_at)
