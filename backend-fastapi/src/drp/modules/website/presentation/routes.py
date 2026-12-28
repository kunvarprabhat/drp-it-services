from fastapi import APIRouter, Depends, status

from drp.core.constants import (
    COMPANY_DOMAIN,
    COMPANY_EMAIL,
    COMPANY_HOURS,
    COMPANY_LOCATION,
    COMPANY_NAME,
    COMPANY_PHONE,
    COMPANY_WHATSAPP,
)
from drp.modules.website.application.dto.inquiry_dto import (
    SubmitInquiryCommand,
    SubscribeNewsletterCommand,
)
from drp.modules.website.application.use_cases.submit_inquiry import SubmitInquiryUseCase
from drp.modules.website.application.use_cases.subscribe_newsletter import (
    SubscribeNewsletterUseCase,
)
from drp.modules.website.presentation.dependencies import (
    get_submit_inquiry_use_case,
    get_subscribe_newsletter_use_case,
)
from drp.modules.website.presentation.schemas import (
    ContactInquiryData,
    ContactInquiryRequest,
    NewsletterRequest,
)
from drp.shared.middleware.rate_limit import rate_limit
from drp.shared.responses.api_response import ApiResponse

public_router = APIRouter(tags=["Public Website"])


@public_router.get("/company")
async def get_company_profile() -> ApiResponse[dict]:
    return ApiResponse(
        data={
            "name": COMPANY_NAME,
            "domain": COMPANY_DOMAIN,
            "email": COMPANY_EMAIL,
            "phone": COMPANY_PHONE,
            "whatsapp": COMPANY_WHATSAPP,
            "location": COMPANY_LOCATION,
            "hours": COMPANY_HOURS,
        }
    )


@public_router.post(
    "/contact",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
async def submit_contact_inquiry(
    payload: ContactInquiryRequest,
    use_case: SubmitInquiryUseCase = Depends(get_submit_inquiry_use_case),
) -> ApiResponse[ContactInquiryData]:
    result = await use_case.execute(
        SubmitInquiryCommand(
            name=payload.name,
            email=str(payload.email),
            phone=payload.phone,
            company=payload.company,
            service=payload.service,
            budget=payload.budget,
            message=payload.message,
        )
    )
    return ApiResponse(
        message="Thank you! Your inquiry has been received by DRP IT Services.",
        data=ContactInquiryData(id=result.id, createdAt=result.created_at),
    )


@public_router.post(
    "/newsletter",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
async def subscribe_newsletter(
    payload: NewsletterRequest,
    use_case: SubscribeNewsletterUseCase = Depends(get_subscribe_newsletter_use_case),
) -> ApiResponse[None]:
    await use_case.execute(SubscribeNewsletterCommand(email=str(payload.email)))
    return ApiResponse(message="Subscribed to DRP IT Services updates.")
