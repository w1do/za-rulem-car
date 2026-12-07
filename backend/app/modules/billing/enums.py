from enum import StrEnum


class PlanInterval(StrEnum):
    month = "month"
    year = "year"


class SubscriptionStatus(StrEnum):
    pending = "pending"
    active = "active"
    past_due = "past_due"
    canceled = "canceled"
    expired = "expired"


class SubscriptionSource(StrEnum):
    payment = "payment"
    manual = "manual"


class PaymentPurpose(StrEnum):
    subscription = "subscription"
    urgency = "urgency"


class PaymentStatus(StrEnum):
    created = "created"
    pending = "pending"
    succeeded = "succeeded"
    failed = "failed"
    canceled = "canceled"
