from enum import StrEnum


class Role(StrEnum):
    client = "client"
    executor = "executor"
    admin = "admin"
