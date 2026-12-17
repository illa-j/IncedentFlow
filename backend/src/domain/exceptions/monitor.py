class MonitorNotFoundError(LookupError):
    def __init__(self, message: str = "Monitor not found"):
        super().__init__(message)
