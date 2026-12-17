from domain.exceptions.conflict import ConflictError


class BillingError(Exception):
    """Base class for billing domain failures."""


class TelegramLinkRequiredError(ConflictError):
    def __init__(
        self,
        message: str = (
            "Connect Telegram to your IncidentFlow account before purchasing a plan."
        ),
    ) -> None:
        super().__init__(message)


class PlanLimitExceededError(BillingError):
    def __init__(self, message: str) -> None:
        super().__init__(message)


class PaymentNotFoundError(LookupError):
    def __init__(self, message: str = "Payment not found") -> None:
        super().__init__(message)
