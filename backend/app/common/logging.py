import logging
import sys

LOG_FORMAT = "%(levelname)s %(name)s: %(message)s"
APP_HANDLER_NAME = "app-stdout"


def configure_logging(level: str) -> None:
    root = logging.getLogger()
    root.setLevel(level.upper())
    if any(getattr(handler, "name", None) == APP_HANDLER_NAME for handler in root.handlers):
        return
    handler = logging.StreamHandler(sys.stdout)
    handler.name = APP_HANDLER_NAME
    handler.setFormatter(logging.Formatter(LOG_FORMAT))
    root.addHandler(handler)
