"""Synthetic, in-process FastMCP proof of concept; not a production server."""

import os

from fastmcp import FastMCP
from fastmcp.server.auth import AuthContext
from fastmcp.exceptions import ResourceError
from mcp.types import ToolAnnotations

mcp = FastMCP("Career Intelligence Phase 00 PoC")
app = mcp.http_app()
_PROFILE = {"user_id": "synthetic-user-1", "target_role": "AI Engineer"}


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=True, openWorldHint=False))
def search_jobs(query: str) -> dict[str, object]:
    """Search a synthetic job fixture; no external source is contacted."""
    return {"query": query, "jobs": [{"id": "synthetic-job-1", "title": "AI Engineer"}]}


def profile_owner_check(ctx: AuthContext) -> bool:
    """Permit only the synthetic profile owner's authenticated identity."""
    return bool(
        ctx.token
        and ctx.token.claims.get("sub") == _PROFILE["user_id"]
        and "profile:read" in ctx.token.scopes
    )


@mcp.resource("career://profile/current", auth=profile_owner_check)
def current_profile() -> dict[str, str]:
    """Synthetic private profile, guarded by the owner claim and scope."""
    return _PROFILE


@mcp.prompt
def explain_job_match(job_title: str, target_role: str) -> str:
    """Compare a job title with a target role without inventing qualifications."""
    return (
        f"Compare this job title: {job_title!r} with this target role: "
        f"{target_role!r}. State uncertainty and do not invent user qualifications."
    )


def read_profile_for_claims(claims: dict[str, object], scopes: set[str]) -> dict[str, str]:
    """Tiny deterministic authorization boundary used by the synthetic tests."""
    if claims.get("sub") != _PROFILE["user_id"] or "profile:read" not in scopes:
        raise ResourceError("Profile not found")
    return _PROFILE


if __name__ == "__main__":
    # FastMCP defaults to STDIO for a locally launched MCP process.
    mcp.run()
