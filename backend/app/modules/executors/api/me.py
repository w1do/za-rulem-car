from fastapi import APIRouter

from app.common.db import SessionDep
from app.common.deps import CurrentUser
from app.common.errors import error_responses
from app.modules.executors.api.schemas import ExecutorResponseItem, ExecutorResponseList
from app.modules.executors.service import responses as responses_service

router = APIRouter(prefix="/me", tags=["Кабинет исполнителя"])


@router.get(
    "/responses",
    response_model=ExecutorResponseList,
    summary="Мои отклики",
    description=(
        "История откликов текущего исполнителя, новые первыми, вместе со статусом заявки. "
        "Контакт клиента здесь не отдаётся. Пустая история — 200 с пустым списком."
    ),
    responses=error_responses(401),
)
async def list_my_responses(session: SessionDep, user: CurrentUser) -> ExecutorResponseList:
    rows = await responses_service.list_mine(session, user)
    return ExecutorResponseList(
        items=[ExecutorResponseItem.from_response(response, request) for response, request in rows],
        total=len(rows),
    )
