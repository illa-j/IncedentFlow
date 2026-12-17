import uuid
from typing import Annotated

from sqlalchemy import UUID
from sqlalchemy.orm import mapped_column

UUID_PRIMARY_KEY = Annotated[
    uuid.UUID,
    mapped_column(UUID, primary_key=True, default=uuid.uuid7),
]

# Backwards-compatible alias for the original spelling used in the skeleton.
UUID_PRIMERY_KEY = UUID_PRIMARY_KEY

