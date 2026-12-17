"""HTTP adapter: FastAPI app, routes, schemas, dependencies and middleware.

The package is split by responsibility:

* ``main`` — application factory, lifespan and router registration;
* ``routes`` — endpoint definitions only;
* ``schemas`` — request/response models;
* ``dependencies`` — FastAPI dependency factories and current-user guards;
* ``middlewares`` — HTTP middleware (CSRF, cache policy);
* ``cache_policy`` — central per-endpoint ``Cache-Control`` policy;
* ``security`` — cookies, CSRF tokens, login lockout and replay protection;
* ``errors`` — exception handlers and validation-message formatting.
"""
