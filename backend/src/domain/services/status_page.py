import re
import uuid
from typing import TYPE_CHECKING

from domain.entities.incident import IncidentDetail
from domain.entities.status_page import (
    PublicStatusPage,
    StatusPage,
    StatusPageWithMonitors,
)
from domain.exceptions import (
    MonitorNotFoundError,
    StatusPageMonitorAlreadyLinkedError,
    StatusPageMonitorNotFoundError,
    StatusPageNotFoundError,
    StatusPageSlugConflictError,
    ValidationError,
)
from domain.services.monitor_views import load_monitor_views
from ports.repositories import (
    IncidentRepositoryInterface,
    MonitorRepositoryInterface,
    MonitorStatsRepositoryInterface,
    StatusPageRepositoryInterface,
)
from ports.services import StatusPageServiceInterface

if TYPE_CHECKING:
    from domain.services.billing import BillingService

_SLUG_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$")
_RESERVED_SLUGS = {
    "api",
    "admin",
    "login",
    "signup",
    "public",
    "www",
    "status",
}


class StatusPageService(StatusPageServiceInterface):
    def __init__(
        self,
        page_repo: StatusPageRepositoryInterface,
        monitor_repo: MonitorRepositoryInterface,
        stats_repo: MonitorStatsRepositoryInterface,
        incident_repo: IncidentRepositoryInterface,
        billing_service: BillingService | None = None,
    ) -> None:
        self.page_repo = page_repo
        self.monitor_repo = monitor_repo
        self.stats_repo = stats_repo
        self.incident_repo = incident_repo
        self.billing_service = billing_service

    @staticmethod
    def _validate_title(value: str) -> str:
        title = value.strip()
        if not title:
            raise ValidationError("title", "Title cannot be empty.")
        if len(title) > 120:
            raise ValidationError(
                "title", "Title must not exceed 120 characters."
            )
        return title

    @staticmethod
    def _validate_description(value: str | None) -> str | None:
        if value is None:
            return None
        description = value.strip()
        if len(description) > 500:
            raise ValidationError(
                "description", "Description must not exceed 500 characters."
            )
        return description

    @staticmethod
    def _validate_slug(value: str) -> str:
        slug = value.strip().lower()
        if slug in _RESERVED_SLUGS:
            raise ValidationError("slug", "This slug is reserved.")
        if not _SLUG_PATTERN.fullmatch(slug):
            raise ValidationError(
                "slug",
                "Slug must be 3-64 lowercase letters, digits or hyphens and "
                "must start and end with a letter or digit.",
            )
        return slug

    async def _owned_page(
        self, user_id: uuid.UUID, page_id: uuid.UUID
    ) -> StatusPage:
        page = await self.page_repo.find_by_user_and_id(user_id, page_id)
        if page is None:
            raise StatusPageNotFoundError
        return page

    async def list_pages(
        self, user_id: uuid.UUID
    ) -> list[StatusPageWithMonitors]:
        pages = await self.page_repo.list_by_user(user_id)
        mapping = await self.page_repo.list_monitor_ids_for_pages(
            {page.id for page in pages}
        )
        return [
            StatusPageWithMonitors(
                page=page, monitor_ids=mapping.get(page.id, [])
            )
            for page in pages
        ]

    async def create_page(
        self,
        user_id: uuid.UUID,
        *,
        title: str,
        slug: str,
        description: str | None,
        is_public: bool,
    ) -> StatusPageWithMonitors:
        clean_title = self._validate_title(title)
        clean_slug = self._validate_slug(slug)
        clean_description = self._validate_description(description)
        if await self.page_repo.slug_exists(clean_slug):
            raise StatusPageSlugConflictError
        if self.billing_service is not None:
            await self.billing_service.ensure_can_create_status_page(user_id)
        created = await self.page_repo.create(
            StatusPage(
                id=uuid.uuid7(),
                user_id=user_id,
                slug=clean_slug,
                title=clean_title,
                description=clean_description,
                is_public=bool(is_public),
            )
        )
        return StatusPageWithMonitors(page=created, monitor_ids=[])

    async def get_page(
        self, user_id: uuid.UUID, page_id: uuid.UUID
    ) -> StatusPageWithMonitors:
        page = await self._owned_page(user_id, page_id)
        monitor_ids = await self.page_repo.list_monitor_ids(page.id)
        return StatusPageWithMonitors(page=page, monitor_ids=monitor_ids)

    async def update_page(
        self, user_id: uuid.UUID, page_id: uuid.UUID, **fields: object
    ) -> StatusPageWithMonitors:
        page = await self._owned_page(user_id, page_id)
        changes: dict[str, object] = {}
        if "title" in fields and fields["title"] is not None:
            changes["title"] = self._validate_title(str(fields["title"]))
        if "slug" in fields and fields["slug"] is not None:
            slug = self._validate_slug(str(fields["slug"]))
            if slug != page.slug:
                if await self.page_repo.slug_exists(
                    slug, exclude_page_id=page.id
                ):
                    raise StatusPageSlugConflictError
                changes["slug"] = slug
        if "description" in fields:
            changes["description"] = self._validate_description(
                None if fields["description"] is None else str(fields["description"])
            )
        if "is_public" in fields and fields["is_public"] is not None:
            changes["is_public"] = bool(fields["is_public"])

        updated = page
        if changes:
            result = await self.page_repo.update(page.id, **changes)
            if result is None:
                raise StatusPageNotFoundError
            updated = result
        monitor_ids = await self.page_repo.list_monitor_ids(updated.id)
        return StatusPageWithMonitors(page=updated, monitor_ids=monitor_ids)

    async def delete_page(
        self, user_id: uuid.UUID, page_id: uuid.UUID
    ) -> None:
        await self._owned_page(user_id, page_id)
        deleted = await self.page_repo.delete(page_id)
        if not deleted:
            raise StatusPageNotFoundError

    async def attach_monitor(
        self, user_id: uuid.UUID, page_id: uuid.UUID, monitor_id: uuid.UUID
    ) -> None:
        page = await self._owned_page(user_id, page_id)
        monitor = await self.monitor_repo.find_by_user_and_id(
            user_id, monitor_id
        )
        if monitor is None:
            raise MonitorNotFoundError
        if await self.page_repo.is_monitor_linked(page.id, monitor.id):
            raise StatusPageMonitorAlreadyLinkedError
        await self.page_repo.add_monitor(page.id, monitor.id)

    async def detach_monitor(
        self, user_id: uuid.UUID, page_id: uuid.UUID, monitor_id: uuid.UUID
    ) -> None:
        page = await self._owned_page(user_id, page_id)
        monitor = await self.monitor_repo.find_by_user_and_id(
            user_id, monitor_id
        )
        if monitor is None:
            raise MonitorNotFoundError
        removed = await self.page_repo.remove_monitor(page.id, monitor.id)
        if not removed:
            raise StatusPageMonitorNotFoundError

    async def get_public_page(self, slug: str) -> PublicStatusPage:
        page = await self.page_repo.find_by_slug(slug.strip().lower())
        if page is None or not page.is_public:
            raise StatusPageNotFoundError
        monitor_ids = await self.page_repo.list_monitor_ids(page.id)
        monitors = await self.monitor_repo.find_by_ids(set(monitor_ids))
        monitors = sorted(
            monitors, key=lambda item: (item.name.lower(), str(item.id))
        )
        views = await load_monitor_views(monitors, self.stats_repo)
        open_incidents = await self.incident_repo.list_open_for_monitors(
            set(monitor_ids)
        )
        monitors_by_id = {monitor.id: monitor for monitor in monitors}
        incidents_detail: list[IncidentDetail] = []
        for incident in open_incidents:
            monitor = monitors_by_id.get(incident.monitor_id)
            if monitor is None:
                continue
            updates = await self.incident_repo.list_updates(incident.id)
            incidents_detail.append(
                IncidentDetail(
                    incident=incident, monitor=monitor, updates=updates
                )
            )
        return PublicStatusPage(
            page=page, monitors=views, active_incidents=incidents_detail
        )
