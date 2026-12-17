from fastapi import Request


def client_ip(request: Request) -> str | None:
    real_ip = request.headers.get("x-real-ip")
    if real_ip and real_ip.strip():
        return real_ip.strip()[:64]
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded and forwarded.strip():
        return forwarded.split(",")[0].strip()[:64]
    if request.client is not None:
        return request.client.host[:64]
    return None
