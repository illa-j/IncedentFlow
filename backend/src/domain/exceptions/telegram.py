class TelegramChatNotFoundError(LookupError):
    def __init__(self, message: str = "Telegram is not connected"):
        super().__init__(message)
