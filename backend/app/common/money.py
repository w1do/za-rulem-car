from app.common.errors import ValidationFailedError

CURRENCY = "RUB"
MAX_AMOUNT_MINOR = 100_000_000


def validate_minor_amount(value: int, field: str = "amount_minor") -> int:
    if value < 0 or value > MAX_AMOUNT_MINOR:
        raise ValidationFailedError(
            details=[
                {"field": field, "message": f"Сумма должна быть от 0 до {MAX_AMOUNT_MINOR} копеек"}
            ]
        )
    return value
