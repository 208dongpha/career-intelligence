import pytest
from fastmcp import Client
from mcp.shared.exceptions import MCPError

from server import mcp, profile_owner_check, read_profile_for_claims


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
