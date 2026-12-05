"""Local-only JWT-authenticated FastMCP transport test server."""

import os

from fastmcp import FastMCP
from fastmcp.server.auth import AuthContext
from fastmcp.server.auth.providers.jwt import JWTVerifier
from fastmcp.exceptions import ResourceError

ISSUER = "https://phase00.test.invalid"
AUDIENCE = "career-intelligence-mcp"

verifier = JWTVerifier(
    public_key=os.environ["PHASE00_TEST_PUBLIC_KEY"],
    issuer=ISSUER,
    audience=AUDIENCE,
)
mcp = FastMCP("Career Intelligence Local Auth Test", auth=verifier)
app = mcp.http_app()


def profile_owner_check(ctx: AuthContext) -> bool:
    token = ctx.token
    return bool(
        token
        and token.claims.get("sub") == "synthetic-user-1"
        and "profile:read" in token.scopes
    )


@mcp.tool
def search_jobs(query: str) -> dict[str, object]:
    """Return a deterministic synthetic job search response."""
    return {"query": query, "jobs": [{"id": "synthetic-job-1", "title": "AI Engineer"}]}


@mcp.resource("career://profile/current", auth=profile_owner_check)
def current_profile() -> dict[str, str]:
    return {"user_id": "synthetic-user-1", "target_role": "AI Engineer"}


@mcp.prompt
def explain_job_match(job_title: str, target_role: str) -> str:
    return f"Compare {job_title!r} with {target_role!r} using only supplied facts."


if __name__ == "__main__":
    mcp.run()
