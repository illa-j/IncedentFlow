from domain.exceptions.conflict import ConflictError


class IncidentNotFoundError(LookupError):
    def __init__(self, message: str = "Incident not found"):
        super().__init__(message)


class IncidentAlreadyResolvedError(ConflictError):
    def __init__(self, message: str = "Incident is already resolved"):
        super().__init__(message)
