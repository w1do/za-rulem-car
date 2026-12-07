from enum import StrEnum


class RequestStatus(StrEnum):
    pending_payment = "pending_payment"
    new = "new"
    has_responses = "has_responses"
    accepted = "accepted"
    completed = "completed"
    canceled = "canceled"
    rejected = "rejected"
    expired = "expired"


class UrgencyPaymentStatus(StrEnum):
    not_required = "not_required"
    pending = "pending"
    paid = "paid"


class ResponseStatus(StrEnum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"
    withdrawn = "withdrawn"


class ModerationStatus(StrEnum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class DisputeStatus(StrEnum):
    open = "open"
    in_review = "in_review"
    resolved = "resolved"
    rejected = "rejected"
