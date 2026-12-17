from logging import getLogger

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.database.models import AdminModel
from adapters.settings import settings

logger = getLogger(__name__)


async def seed_admin(db: AsyncSession) -> None:
    """Create the bootstrap owner from the environment, once.

    An existing account is left exactly as it is. Promotion to owner is an
    explicit operator action, not something an env-file edit silently does.
    """
    admin = await db.scalar(
        select(AdminModel).where(AdminModel.username == settings.ADMIN_USERNAME)
    )
    if admin is not None:
        if not admin.is_owner:
            logger.warning(
                "Admin %r exists without the owner flag; not promoting it "
                "automatically.",
                settings.ADMIN_USERNAME,
            )
        return

    admin = AdminModel.create(
        settings.ADMIN_USERNAME,
        settings.ADMIN_PASSWORD,
        is_owner=True,
    )
    db.add(admin)
    try:
        await db.flush()
    except IntegrityError:
        await db.rollback()
