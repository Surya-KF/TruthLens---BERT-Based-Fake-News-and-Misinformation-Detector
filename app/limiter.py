from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address


def get_client_ip(request: Request) -> str:
    """
    Resolve client IP safely behind reverse proxies (HF Spaces, Nginx, Render)
    using X-Forwarded-For / X-Real-IP, falling back to direct socket address.
    """
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip

    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()

    return get_remote_address(request)


# Shared rate limiter — uses proxy-aware client IP as the key.
limiter = Limiter(key_func=get_client_ip)
