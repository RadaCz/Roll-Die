from __future__ import annotations

import pytest

from app import health_details


@pytest.mark.asyncio
async def test_probe_ollama_reachable_returns_false_when_client_setup_fails(monkeypatch):
    class Settings:
        ollama_url = "http://ollama.test"

    class FailingAsyncClient:
        def __init__(self, **_kwargs):
            raise ImportError("SOCKS support is unavailable")

    monkeypatch.setattr(health_details, "get_settings", lambda: Settings())
    monkeypatch.setattr(health_details, "get_chain_names", lambda _settings: ("ollama",))
    monkeypatch.setattr(health_details.httpx, "AsyncClient", FailingAsyncClient)

    assert await health_details.probe_ollama_reachable() is False
