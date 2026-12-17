from adapters.api.main import app


async def test_public_config_exposes_only_public_values(client):
    response = await client.get("/config")

    assert response.status_code == 200, response.text
    payload = response.json()
    assert set(payload) == {
        "google_enabled",
        "google_client_id",
        "telegram_enabled",
        "telegram_bot_username",
    }
    assert response.headers["cache-control"].startswith("public")


async def test_public_config_is_documented():
    schema = app.openapi()
    assert "/config" in schema["paths"]
