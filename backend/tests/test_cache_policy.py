from starlette.responses import Response

from adapters.api.cache_policy import CACHE_POLICIES, CachePolicy
from adapters.api.main import app
from adapters.api.middlewares.cache_policy import _merge_vary


def _effective_routes():
    for route in app.router.routes:
        candidates = getattr(route, "effective_candidates", None)
        if callable(candidates):
            yield from candidates()
        elif getattr(route, "path", None):
            yield route


def test_every_route_has_a_cache_policy():
    actual = {
        ("GET" if method == "HEAD" else method, route.path)
        for route in _effective_routes()
        for method in (route.methods or ())
    }

    assert actual == set(CACHE_POLICIES)


def test_cache_policy_rendering():
    assert CachePolicy.no_store().header() == "no-store"
    assert (
        CachePolicy.public(60, stale_while_revalidate=5).header()
        == "public, max-age=60, stale-while-revalidate=5"
    )
    assert (
        CachePolicy.private(30).header()
        == "private, max-age=30, must-revalidate"
    )


def test_private_policy_preserves_existing_vary():
    response = Response(headers={"Vary": "Origin"})

    _merge_vary(response, ("Authorization", "Cookie"))

    assert response.headers["Vary"] == "Origin, Authorization, Cookie"


async def test_private_api_response_is_not_cached(client):
    response = await client.get("/users/me/")

    assert response.status_code == 401
    assert response.headers["cache-control"] == "no-store"


async def test_unknown_path_is_not_cached(client):
    response = await client.get("/does-not-exist")

    assert response.status_code == 404
    assert response.headers["cache-control"] == "no-store"


async def test_health_is_not_cached(client):
    response = await client.get("/health")

    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-store"


async def test_public_docs_are_cacheable(client):
    response = await client.get("/openapi.json")

    assert response.status_code == 200
    assert (
        response.headers["cache-control"]
        == "public, max-age=300, stale-while-revalidate=60"
    )


async def test_head_uses_get_cache_policy(client):
    response = await client.head("/openapi.json")

    assert response.status_code == 200
    assert response.headers["cache-control"].startswith("public")
