import logging

import pytest
from fastapi import FastAPI

from app.common.mail import Mailer
from app.common.settings import Settings


def _settings(app_env: str) -> Settings:
    return Settings(
        app_env=app_env,
        app_name="ZaRulem",
        magic_link_base_url="http://localhost:5173",
    )


async def test_dev_mailer_logs_magic_link(caplog: pytest.LogCaptureFixture) -> None:
    mailer = Mailer(_settings("dev"))
    with caplog.at_level(logging.INFO, logger="app.mail"):
        await mailer.send_magic_link("client@example.com", "secret-token", 15)

    assert "http://localhost:5173/auth/callback?token=secret-token" in caplog.text
    assert "ZaRulem" in caplog.text


async def test_production_mailer_does_not_log_token(
    caplog: pytest.LogCaptureFixture,
) -> None:
    mailer = Mailer(_settings("production"))
    with caplog.at_level(logging.INFO, logger="app.mail"):
        await mailer.send_magic_link("client@example.com", "secret-token", 15)

    assert "client@example.com" in caplog.text
    assert "secret-token" not in caplog.text
    assert "auth/callback" not in caplog.text


async def test_dev_mail_link_reaches_app_log(
    app: FastAPI, caplog: pytest.LogCaptureFixture
) -> None:
    assert logging.getLogger("app.mail").isEnabledFor(logging.INFO)

    mailer = Mailer(app.state.settings)
    with caplog.at_level(logging.INFO):
        await mailer.send_magic_link("client@example.com", "secret-token", 15)

    assert "http://localhost:5173/auth/callback?token=secret-token" in caplog.text
