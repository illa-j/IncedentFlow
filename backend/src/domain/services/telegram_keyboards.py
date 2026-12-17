from __future__ import annotations

import ipaddress
from urllib.parse import urlparse
from uuid import UUID

REPLY_BUTTON_STATUS = "Status"
REPLY_BUTTON_MONITORS = "Monitors"
REPLY_BUTTON_INCIDENTS = "Incidents"
REPLY_BUTTON_HELP = "Help"
REPLY_BUTTON_PAUSE = "Pause alerts"
REPLY_BUTTON_RESUME = "Resume alerts"
REPLY_BUTTON_START = "Start"

TEXT_BUTTON_COMMANDS: dict[str, str] = {
    REPLY_BUTTON_STATUS.lower(): "/status",
    REPLY_BUTTON_MONITORS.lower(): "/monitors",
    REPLY_BUTTON_INCIDENTS.lower(): "/incidents",
    REPLY_BUTTON_HELP.lower(): "/help",
    REPLY_BUTTON_PAUSE.lower(): "/stop",
    REPLY_BUTTON_RESUME.lower(): "/resume",
    REPLY_BUTTON_START.lower(): "/start",
}

_SHARED_ADDRESS_SPACE = ipaddress.ip_network("100.64.0.0/10")
_BLOCKED_BUTTON_HOSTS = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
}
_BLOCKED_BUTTON_SUFFIXES = (".localhost", ".local", ".internal")


def main_reply_keyboard(
    *, notifications_enabled: bool | None
) -> dict[str, object]:
    """Persistent chat buttons for the most common bot commands.

    ``notifications_enabled=None`` means the chat is not linked yet.
    """
    rows: list[list[dict[str, str]]] = [
        [
            {"text": REPLY_BUTTON_STATUS},
            {"text": REPLY_BUTTON_MONITORS},
        ],
        [
            {"text": REPLY_BUTTON_INCIDENTS},
            {"text": REPLY_BUTTON_HELP},
        ],
    ]
    if notifications_enabled is None:
        rows.append([{"text": REPLY_BUTTON_START}])
    elif notifications_enabled:
        rows.append([{"text": REPLY_BUTTON_PAUSE}])
    else:
        rows.append([{"text": REPLY_BUTTON_RESUME}])
    return {
        "keyboard": rows,
        "resize_keyboard": True,
        "is_persistent": True,
        "input_field_placeholder": "Choose an action or type a command",
    }


def incident_console_url(public_app_url: str, incident_id: UUID) -> str:
    return f"{public_app_url.rstrip('/')}/console/incidents/{incident_id}"


def _is_telegram_button_url(url: str) -> bool:
    """Telegram rejects localhost/private hosts in inline URL buttons.

    Returning False lets the bot keep sending the alert with the action
    buttons instead of failing the whole ``sendMessage`` call with HTTP 400.
    """
    try:
        parsed = urlparse(url.strip())
    except ValueError:
        return False
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        return False
    host = parsed.hostname.encode("idna").decode("ascii").lower().rstrip(".")
    if not host:
        return False
    if host in _BLOCKED_BUTTON_HOSTS or host.endswith(_BLOCKED_BUTTON_SUFFIXES):
        return False
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return True
    if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
        address = address.ipv4_mapped
    if not address.is_global:
        return False
    if (
        isinstance(address, ipaddress.IPv4Address)
        and address in _SHARED_ADDRESS_SPACE
    ):
        return False
    return True


def opened_incident_keyboard(
    incident_id: UUID,
    public_app_url: str,
    *,
    acknowledged: bool = False,
) -> dict[str, object]:
    actions: list[dict[str, str]] = []
    if not acknowledged:
        actions.append(
            {
                "text": "Acknowledge",
                "callback_data": f"incident:ack:{incident_id}",
            }
        )
    actions.append(
        {
            "text": "Resolve",
            "callback_data": f"incident:resolve:{incident_id}",
        }
    )
    rows: list[list[dict[str, str]]] = [actions]
    console_url = incident_console_url(public_app_url, incident_id)
    if _is_telegram_button_url(console_url):
        rows.append(
            [
                {
                    "text": "Open in IncidentFlow",
                    "url": console_url,
                }
            ]
        )
    return {"inline_keyboard": rows}


def resolved_incident_keyboard(
    incident_id: UUID, public_app_url: str
) -> dict[str, object] | None:
    console_url = incident_console_url(public_app_url, incident_id)
    if not _is_telegram_button_url(console_url):
        return None
    return {
        "inline_keyboard": [
            [
                {
                    "text": "View incident",
                    "url": console_url,
                }
            ]
        ]
    }


def view_incident_keyboard(
    incident_id: UUID, public_app_url: str
) -> dict[str, object] | None:
    return resolved_incident_keyboard(incident_id, public_app_url)
