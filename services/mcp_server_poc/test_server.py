import asyncio
import os
import socket
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

import pytest
from fastmcp import Client
from fastmcp.client.auth import BearerAuth
from fastmcp.client.transports import StdioTransport
from fastmcp.server.auth.providers.jwt import RSAKeyPair
from mcp.shared.exceptions import MCPError

from server import mcp, profile_owner_check, read_profile_for_claims

HERE = Path(__file__).parent
ISSUER = "https://phase00.test.invalid"
AUDIENCE = "career-intelligence-mcp"


@pytest.mark.asyncio
async def test_client_discovers_and_calls_tool_and_respects_private_resource_policy():
    async with Client(mcp) as client:
        tools = await client.list_tools()
        assert [tool.name for tool in tools] == ["search_jobs"]

        result = await client.call_tool("search_jobs", {"query": "AI"})
        assert result.structured_content["jobs"][0]["id"] == "synthetic-job-1"

        resources = await client.list_resources()
        assert not any(resource.uri == "career://profile/current" for resource in resources)
        with pytest.raises(MCPError, match="Resource not found"):
            await client.read_resource("career://profile/current")

        prompts = await client.list_prompts()
        assert any(prompt.name == "explain_job_match" for prompt in prompts)
        prompt = await client.get_prompt(
            "explain_job_match",
            {"job_title": "AI Engineer", "target_role": "AI Engineer"},
        )
        assert "do not invent user qualifications" in prompt.messages[0].content.text


def test_owner_policy_allows_matching_user_and_scope():
    from types import SimpleNamespace

    token = SimpleNamespace(
        claims={"sub": "synthetic-user-1"},
        scopes=["profile:read"],
    )
    assert profile_owner_check(SimpleNamespace(token=token))
    assert read_profile_for_claims(token.claims, set(token.scopes))["user_id"] == token.claims["sub"]


def test_owner_policy_rejects_wrong_user_or_missing_scope():
    from types import SimpleNamespace

    assert not profile_owner_check(
        SimpleNamespace(
            token=SimpleNamespace(claims={"sub": "other-user"}, scopes=["profile:read"])
        )
    )
    assert not profile_owner_check(
        SimpleNamespace(
            token=SimpleNamespace(claims={"sub": "synthetic-user-1"}, scopes=[])
        )
    )
    with pytest.raises(Exception, match="Profile not found"):
        read_profile_for_claims({"sub": "other-user"}, {"profile:read"})


@pytest.mark.asyncio
async def test_stdio_transport_discovers_calls_and_reads_prompt():
    transport = StdioTransport(
        command=sys.executable,
        args=[str(HERE / "server.py")],
        cwd=str(HERE),
    )
    async with Client(transport) as client:
        assert [tool.name for tool in await client.list_tools()] == ["search_jobs"]
        result = await client.call_tool("search_jobs", {"query": "synthetic"})
        assert result.structured_content["jobs"][0]["title"] == "AI Engineer"
        assert any(r.uri == "career://profile/current" for r in await client.list_resources())
        prompt = await client.get_prompt(
            "explain_job_match", {"job_title": "Engineer", "target_role": "AI Engineer"}
        )
        assert "do not invent user qualifications" in prompt.messages[0].content.text


@pytest.fixture
def local_http_server():
    key_pair = RSAKeyPair.generate()
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]

    env = os.environ.copy()
    env["PHASE00_TEST_PUBLIC_KEY"] = key_pair.public_key
    process = subprocess.Popen(
        [
            sys.executable, "-m", "uvicorn", "auth_server:app",
            "--host", "127.0.0.1", "--port", str(port), "--log-level", "error",
        ],
        cwd=HERE,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    base_url = f"http://127.0.0.1:{port}/mcp"

    async def wait_until_ready():
        for _ in range(100):
            if process.poll() is not None:
                raise RuntimeError("Local FastMCP test server exited before readiness")
            try:
                urllib.request.urlopen(base_url, timeout=0.2)
            except urllib.error.HTTPError as response:
                if response.code in (401, 405):
                    return
            except (urllib.error.URLError, TimeoutError):
                pass
            await asyncio.sleep(0.05)
        raise TimeoutError("Local FastMCP test server did not become ready")

    asyncio.run(wait_until_ready())
    try:
        yield base_url, key_pair
    finally:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=5)


def _token(key_pair, *, subject="synthetic-user-1", scopes=None, audience=AUDIENCE, expiry=60):
    return key_pair.create_token(
        subject=subject,
        issuer=ISSUER,
        audience=audience,
        scopes=scopes or ["profile:read"],
        expires_in_seconds=expiry,
    )


@pytest.mark.asyncio
async def test_streamable_http_authenticates_and_supports_mcp_operations(local_http_server):
    url, key_pair = local_http_server
    token = _token(key_pair)
    async with Client(url, auth=BearerAuth(token)) as client:
        assert [tool.name for tool in await client.list_tools()] == ["search_jobs"]
        result = await client.call_tool("search_jobs", {"query": "synthetic"})
        assert result.structured_content["jobs"][0]["id"] == "synthetic-job-1"
        assert any(r.uri == "career://profile/current" for r in await client.list_resources())
        profile = await client.read_resource("career://profile/current")
        assert "synthetic-user-1" in profile[0].text
        prompt = await client.get_prompt(
            "explain_job_match", {"job_title": "Engineer", "target_role": "AI Engineer"}
        )
        assert "supplied facts" in prompt.messages[0].content.text


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "token_kind",
    ["missing", "invalid", "expired", "wrong_audience"],
)
async def test_streamable_http_rejects_invalid_credentials(local_http_server, token_kind):
    url, key_pair = local_http_server
    token = {
        "missing": None,
        "invalid": "not-a-jwt",
        "expired": _token(key_pair, expiry=-10),
        "wrong_audience": _token(key_pair, audience="another-service"),
    }[token_kind]
    kwargs = {} if token is None else {"auth": BearerAuth(token)}
    with pytest.raises(Exception):
        async with Client(url, **kwargs) as client:
            await client.list_tools()


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("subject", "scopes"),
    [
        ("synthetic-user-1", ["mcp:access"]),
        ("another-synthetic-user", ["mcp:access", "profile:read"]),
    ],
)
async def test_streamable_http_denies_insufficient_scope_and_cross_user(
    local_http_server, subject, scopes
):
    url, key_pair = local_http_server
    async with Client(url, auth=BearerAuth(_token(key_pair, subject=subject, scopes=scopes))) as client:
        assert not any(r.uri == "career://profile/current" for r in await client.list_resources())
        with pytest.raises(MCPError, match="Resource not found"):
            await client.read_resource("career://profile/current")
