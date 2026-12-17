from domain.exceptions.conflict import ConflictError


class StatusPageNotFoundError(LookupError):
    def __init__(self, message: str = "Status page not found"):
        super().__init__(message)


class StatusPageSlugConflictError(ConflictError):
    def __init__(self, message: str = "Status page slug is already in use"):
        super().__init__(message)


class StatusPageMonitorAlreadyLinkedError(ConflictError):
    def __init__(self, message: str = "Monitor is already attached to this status page"):
        super().__init__(message)


class StatusPageMonitorNotFoundError(LookupError):
    def __init__(self, message: str = "Monitor is not attached to this status page"):
        super().__init__(message)
