from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from sqlalchemy import select

from adapters.database.models import (
    AdminModel,
    AdminRefreshTokenModel,
    UserModel,
    UserRefreshTokenModel,
)
from adapters.database.token_cleanup import cleanup_expired_refresh_tokens


async def test_cleanup_expired_refresh_tokens_keeps_valid_sessions(session):
    now = datetime.now(UTC)
    user = UserModel(telegram_id=777001, first_name="Cleanup")
    session.add(user)
    await session.flush()

    admin = await session.scalar(select(AdminModel).limit(1))
    assert admin is not None

    expired_user = UserRefreshTokenModel(
        user_id=user.id,
        _hashed_token=uuid4().hex,
        expires_at=now - timedelta(hours=1),
    )
    valid_user = UserRefreshTokenModel(
        user_id=user.id,
        _hashed_token=uuid4().hex,
        expires_at=now + timedelta(hours=1),
    )
    expired_admin = AdminRefreshTokenModel(
        admin_id=admin.id,
        _hashed_token=uuid4().hex,
        expires_at=now - timedelta(hours=1),
    )
    valid_admin = AdminRefreshTokenModel(
        admin_id=admin.id,
        _hashed_token=uuid4().hex,
        expires_at=now + timedelta(hours=1),
    )
    session.add_all(
        [expired_user, valid_user, expired_admin, valid_admin]
    )
    await session.commit()

    counts = await cleanup_expired_refresh_tokens(session, now=now)
    await session.commit()

    assert counts == (1, 1)
    remaining_users = set(
        (
            await session.scalars(
                select(UserRefreshTokenModel.id).where(
                    UserRefreshTokenModel.user_id == user.id
                )
            )
        ).all()
    )
    remaining_admins = set(
        (
            await session.scalars(
                select(AdminRefreshTokenModel.id).where(
                    AdminRefreshTokenModel.admin_id == admin.id
                )
            )
        ).all()
    )
    assert remaining_users == {valid_user.id}
    assert remaining_admins == {valid_admin.id}
