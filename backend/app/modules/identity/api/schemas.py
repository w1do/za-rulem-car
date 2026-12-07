from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field

from app.modules.identity.enums import Role
from app.modules.identity.models import User


class MagicLinkRequest(BaseModel):
    email: EmailStr = Field(description="Адрес почты, на который придёт одноразовая ссылка входа")


class ConsumeMagicLinkRequest(BaseModel):
    token: str = Field(min_length=16, max_length=128, description="Одноразовый токен из письма")


class MagicLinkSent(BaseModel):
    sent: bool = Field(description="Письмо поставлено в очередь отправки")
    ttl_seconds: int = Field(description="Срок жизни ссылки в секундах")


class TokenResponse(BaseModel):
    access_token: str = Field(description="Токен для заголовка Authorization: Bearer")
    token_type: Literal["bearer"] = Field(default="bearer", description="Схема авторизации")
    expires_in: int = Field(description="Срок жизни токена в секундах")


class MeView(BaseModel):
    id: int = Field(description="Идентификатор пользователя")
    email: str = Field(description="Адрес почты")
    roles: list[Role] = Field(description="Роли пользователя: client, executor, admin")
    is_verified: bool = Field(
        description="Почта подтверждена входом по одноразовой ссылке; "
        "верификация исполнителя смотрится в профиле исполнителя"
    )

    @classmethod
    def from_user(cls, user: User) -> "MeView":
        return cls(
            id=user.id,
            email=user.email,
            roles=[item.role for item in user.roles],
            is_verified=user.email_verified_at is not None,
        )


class AdminUserView(BaseModel):
    id: int = Field(description="Идентификатор пользователя")
    email: str = Field(description="Адрес почты")
    roles: list[Role] = Field(description="Роли пользователя")
    is_active: bool = Field(description="Аккаунт не заблокирован")
    is_verified: bool = Field(description="Почта подтверждена")
    created_at: datetime = Field(description="Дата регистрации")

    @classmethod
    def from_user(cls, user: User) -> "AdminUserView":
        return cls(
            id=user.id,
            email=user.email,
            roles=[item.role for item in user.roles],
            is_active=user.is_active,
            is_verified=user.email_verified_at is not None,
            created_at=user.created_at,
        )


class AdminUserUpdate(BaseModel):
    is_active: bool | None = Field(default=None, description="Заблокировать или разблокировать")
    roles: list[Role] | None = Field(default=None, description="Новый полный набор ролей")
