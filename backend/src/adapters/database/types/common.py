from datetime import datetime
from typing import Annotated

from sqlalchemy import BigInteger, Boolean, DateTime, String
from sqlalchemy.orm import mapped_column

STRING_64 = Annotated[str, mapped_column(String(64))]
STRING_100 = Annotated[str, mapped_column(String(100))]
STRING_100_UNIQUE = Annotated[str, mapped_column(String(100), unique=True)]
STRING_255 = Annotated[str, mapped_column(String(255))]
STRING_255_NULLABLE = Annotated[str | None, mapped_column(String(255), nullable=True)]
STRING_320_NULLABLE = Annotated[str | None, mapped_column(String(320), nullable=True)]
STRING_512_NULLABLE = Annotated[str | None, mapped_column(String(512), nullable=True)]
STRING_10_NULLABLE = Annotated[str | None, mapped_column(String(10), nullable=True)]

BIGINT_UNIQUE_NULLABLE = Annotated[
    int | None,
    mapped_column(BigInteger, unique=True, nullable=True, index=True),
]
BOOLEAN_DEFAULT_FALSE = Annotated[
    bool, mapped_column(Boolean, default=False, nullable=False)
]
TIMESTAMP_TZ = Annotated[datetime, mapped_column(DateTime(timezone=True))]
TIMESTAMP_TZ_NULLABLE = Annotated[
    datetime | None, mapped_column(DateTime(timezone=True), nullable=True)
]

