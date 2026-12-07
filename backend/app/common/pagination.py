from dataclasses import dataclass
from typing import Annotated, Any, Generic, TypeVar

from fastapi import Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

T = TypeVar("T")

MAX_PER_PAGE = 100


@dataclass(frozen=True)
class PageParams:
    page: int
    per_page: int

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.per_page


def page_params(
    page: int = Query(default=1, ge=1, description="Номер страницы, начиная с 1"),
    per_page: int = Query(
        default=20, ge=1, le=MAX_PER_PAGE, description="Размер страницы, до 100 записей"
    ),
) -> PageParams:
    return PageParams(page=page, per_page=per_page)


PageParamsDep = Annotated[PageParams, Depends(page_params)]


class PagedResponse(BaseModel, Generic[T]):
    items: list[T] = Field(description="Записи текущей страницы")
    total: int = Field(description="Всего записей по фильтру")
    page: int = Field(description="Текущая страница")
    per_page: int = Field(description="Размер страницы")


async def fetch_page(
    session: AsyncSession, statement: Select[Any], params: PageParams
) -> tuple[list[Any], int]:
    total = await session.scalar(
        select(func.count()).select_from(statement.order_by(None).subquery())
    )
    rows = (await session.scalars(statement.limit(params.per_page).offset(params.offset))).all()
    return list(rows), int(total or 0)
