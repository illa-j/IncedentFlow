from enum import StrEnum


class MonitorStatus(StrEnum):
    pending = "pending"
    operational = "operational"
    degraded = "degraded"
    down = "down"


class IncidentStatus(StrEnum):
    investigating = "investigating"
    identified = "identified"
    monitoring = "monitoring"
    resolved = "resolved"


class IncidentSeverity(StrEnum):
    minor = "minor"
    major = "major"
    critical = "critical"


class IncidentSource(StrEnum):
    probe = "probe"
    manual = "manual"


class AuthorType(StrEnum):
    user = "user"
    admin = "admin"
    system = "system"


class ProbeErrorCode(StrEnum):
    timeout = "timeout"
    dns = "dns"
    tls = "tls"
    connection = "connection"
    blocked_target = "blocked_target"
    redirects = "redirects"
    invalid_url = "invalid_url"
