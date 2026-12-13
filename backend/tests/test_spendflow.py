"""End-to-end tests for SpendFlow REST API, database persistence, RBAC, and MCP Streamable HTTP."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import anyio
import httpx
import pytest
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _wait_for_health(base_url: str, timeout: float = 15.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            resp = httpx.get(f"{base_url}/health", timeout=1.5)
            if resp.status_code == 200:
                return
        except Exception:
            pass
        time.sleep(0.25)
    raise RuntimeError(f"Server at {base_url} did not become healthy within {timeout}s")


@pytest.fixture(scope="module")
def live_server():
    """Start a real uvicorn server backed by an isolated temp SQLite DB, then restart to prove persistence."""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmpdir:
        db_path = Path(tmpdir) / "test_spendflow.db"
        port = _free_port()
        base_url = f"http://127.0.0.1:{port}"
        env = os.environ.copy()
        env["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
        env["SECRET_KEY"] = "test-secret-key-for-spendflow-pytest"
        env["DEMO_PASSWORD"] = "SpendFlow#Demo2026"
        env["PYTHONPATH"] = str(BACKEND_DIR)

        proc = subprocess.Popen(
            [
                sys.executable,
                "-m",
                "uvicorn",
                "app.main:app",
                "--host",
                "127.0.0.1",
                "--port",
                str(port),
            ],
            cwd=str(BACKEND_DIR),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        state = {"base_url": base_url, "db_path": db_path, "env": env, "port": port, "proc": proc}
        try:
            _wait_for_health(base_url)
            yield state
        finally:
            active_proc = state["proc"]
            if active_proc.poll() is None:
                active_proc.terminate()
                active_proc.wait(timeout=5)


def _login(base_url: str, email: str, password: str = "SpendFlow#Demo2026") -> str:
    resp = httpx.post(f"{base_url}/api/auth/login", json={"email": email, "password": password}, timeout=5.0)
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def test_seed_demo_data_and_rbac(live_server):
    base_url = live_server["base_url"]

    # Unauthenticated access should be rejected
    unauth = httpx.get(f"{base_url}/api/requests", timeout=5.0)
    assert unauth.status_code == 401

    emp_token = _login(base_url, "employee@spendflow.demo")
    mgr_token = _login(base_url, "manager@spendflow.demo")
    adm_token = _login(base_url, "admin@spendflow.demo")

    # Wrong password rejected
    bad_login = httpx.post(
        f"{base_url}/api/auth/login",
        json={"email": "admin@spendflow.demo", "password": "wrong-password"},
        timeout=5.0,
    )
    assert bad_login.status_code == 401

    # Initial 5 demo requests should exist
    reqs = httpx.get(
        f"{base_url}/api/requests",
        headers={"Authorization": f"Bearer {emp_token}"},
        timeout=5.0,
    )
    assert reqs.status_code == 200
    data = reqs.json()
    assert len(data) == 5
    assert all(item["is_demo"] is True for item in data)

    # Employee cannot approve a request or update budgets (403 Forbidden)
    forbidden = httpx.post(
        f"{base_url}/api/requests/PR-1001/approve",
        json={"comment": "Self approval attempt"},
        headers={"Authorization": f"Bearer {emp_token}"},
        timeout=5.0,
    )
    assert forbidden.status_code == 403

    forbidden_budget = httpx.put(
        f"{base_url}/api/budgets/Sales",
        json={"allocated_budget": 350000},
        headers={"Authorization": f"Bearer {emp_token}"},
        timeout=5.0,
    )
    assert forbidden_budget.status_code == 403

    # Admin can update a department budget and restore it
    updated_budget = httpx.put(
        f"{base_url}/api/budgets/Sales",
        json={"allocated_budget": 350000},
        headers={"Authorization": f"Bearer {adm_token}"},
        timeout=5.0,
    )
    assert updated_budget.status_code == 200
    assert updated_budget.json()["allocated_budget"] == 350000.0
    httpx.put(
        f"{base_url}/api/budgets/Sales",
        json={"allocated_budget": 300000},
        headers={"Authorization": f"Bearer {adm_token}"},
        timeout=5.0,
    )

    # Manual creation via REST API works
    created = httpx.post(
        f"{base_url}/api/requests",
        json={
            "item_name": "Ergonomic Monitors",
            "description": "27-inch 4K displays for design team",
            "requester_name": "Rahul Sharma",
            "department": "IT",
            "quantity": 2,
            "unit_price": 32000,
            "justification": "Needed for UI/UX design QA",
            "priority": "Medium",
        },
        headers={"Authorization": f"Bearer {emp_token}"},
        timeout=5.0,
    )
    assert created.status_code == 201, created.text
    created_data = created.json()
    assert created_data["total_amount"] == 64000.0
    assert created_data["is_demo"] is False
    assert created_data["source"] == "web"

    # Rejecting an already approved demo request fails cleanly
    bad_reject = httpx.post(
        f"{base_url}/api/requests/PR-1002/reject",
        json={"comment": "Should fail"},
        headers={"Authorization": f"Bearer {mgr_token}"},
        timeout=5.0,
    )
    assert bad_reject.status_code == 400


def test_mcp_streamable_http_and_human_edit_roundtrip(live_server):
    base_url = live_server["base_url"]
    mcp_url = f"{base_url}/mcp"
    mgr_token = _login(base_url, "manager@spendflow.demo")

    async def _run_mcp_flow():
        async with streamable_http_client(mcp_url) as (read_stream, write_stream):
            async with ClientSession(read_stream, write_stream) as session:
                await session.initialize()

                tools_result = await session.list_tools()
                tool_names = {t.name for t in tools_result.tools}
                expected_tools = {
                    "create_purchase_request",
                    "list_purchase_requests",
                    "get_purchase_request",
                    "update_purchase_request",
                    "approve_purchase_request",
                    "reject_purchase_request",
                    "get_department_budget",
                    "get_spending_summary",
                }
                assert expected_tools.issubset(tool_names)

                # Create request via Claude MCP tool without optional description
                res = await session.call_tool(
                    "create_purchase_request",
                    {
                        "item_name": "Workstation Laptops (Batch 2)",
                        "requester_name": "Rahul Sharma",
                        "department": "IT",
                        "quantity": 5,
                        "unit_price": 60000,
                        "justification": "Employee onboarding",
                        "priority": "High",
                    },
                )
                assert not res.is_error

                # Invalid department via MCP returns structured MCP error
                bad_mcp = await session.call_tool(
                    "get_department_budget",
                    {"department": "UnknownDept"},
                )
                assert bad_mcp.is_error
                assert "Department must be one of" in bad_mcp.content[0].text
                payload = json.loads(res.content[0].text)
                assert payload["success"] is True
                pr_number = payload["purchase_request"]["request_number"]
                assert payload["purchase_request"]["total_amount"] == 300000.0
                assert payload["purchase_request"]["source"] == "claude_mcp"

                # List via MCP tool
                list_res = await session.call_tool(
                    "list_purchase_requests",
                    {"status": "Pending", "department": "IT"},
                )
                assert not list_res.is_error
                list_json = json.loads(list_res.content[0].text)
                assert any(item["request_number"] == pr_number for item in list_json["purchase_requests"])

                # Update via MCP tool then verify total recalculation
                upd_res = await session.call_tool(
                    "update_purchase_request",
                    {"request_number": pr_number, "priority": "Urgent"},
                )
                assert not upd_res.is_error
                assert json.loads(upd_res.content[0].text)["purchase_request"]["priority"] == "Urgent"

                # Budget check via MCP tool
                budget_res = await session.call_tool("get_department_budget", {"department": "IT"})
                assert not budget_res.is_error
                budget_json = json.loads(budget_res.content[0].text)
                assert budget_json["budget"]["allocated_budget"] == 500000.0

                return pr_number

    pr_number = anyio.run(_run_mcp_flow)

    # Human views and edits the Claude-created request in the web API
    fetched = httpx.get(
        f"{base_url}/api/requests/{pr_number}",
        headers={"Authorization": f"Bearer {mgr_token}"},
        timeout=5.0,
    )
    assert fetched.status_code == 200
    assert fetched.json()["item_name"] == "Workstation Laptops (Batch 2)"

    edited = httpx.patch(
        f"{base_url}/api/requests/{pr_number}",
        json={"quantity": 6, "unit_price": 58000},
        headers={"Authorization": f"Bearer {mgr_token}"},
        timeout=5.0,
    )
    assert edited.status_code == 200, edited.text
    assert edited.json()["total_amount"] == 348000.0

    # Approve the updated request via web API
    approved = httpx.post(
        f"{base_url}/api/requests/{pr_number}/approve",
        json={"comment": "Approved after price negotiation"},
        headers={"Authorization": f"Bearer {mgr_token}"},
        timeout=5.0,
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "Approved"
    assert len(approved.json()["approval_history"]) == 4  # Created, MCP Updated, Human Updated, Approved

    # Retrieve the human-edited & approved record back through Claude MCP!
    async def _verify_mcp_sees_human_edit():
        async with streamable_http_client(mcp_url) as (read_stream, write_stream):
            async with ClientSession(read_stream, write_stream) as session:
                await session.initialize()
                get_res = await session.call_tool("get_purchase_request", {"request_number": pr_number})
                assert not get_res.is_error
                req_json = json.loads(get_res.content[0].text)["purchase_request"]
                assert req_json["quantity"] == 6
                assert req_json["unit_price"] == 58000.0
                assert req_json["total_amount"] == 348000.0
                assert req_json["status"] == "Approved"

                summary_res = await session.call_tool("get_spending_summary", {"department": "IT"})
                assert not summary_res.is_error
                summary_json = json.loads(summary_res.content[0].text)["spending_summary"]
                assert summary_json["approved_amount"] == 348000.0

                # Also exercise approve_purchase_request MCP tool on a pending IT request (PR-1004)
                app_res = await session.call_tool(
                    "approve_purchase_request",
                    {
                        "request_number": "PR-1004",
                        "approver_name": "Arjun Mehta",
                        "comment": "Approved cloud renewal via Claude MCP",
                    },
                )
                assert not app_res.is_error
                assert json.loads(app_res.content[0].text)["purchase_request"]["status"] == "Approved"

    anyio.run(_verify_mcp_sees_human_edit)


def test_budget_warning_on_oversized_request_and_persistence_across_restart(live_server):
    base_url = live_server["base_url"]
    mgr_token = _login(base_url, "manager@spendflow.demo")

    # IT now has 500,000 - 348,000 = 152,000 available. Submitting 200,000 should warn, not reject.
    oversized = httpx.post(
        f"{base_url}/api/requests",
        json={
            "item_name": "Enterprise Security Appliance",
            "description": "Hardware firewall cluster",
            "requester_name": "Karan Patel",
            "department": "IT",
            "quantity": 1,
            "unit_price": 200000,
            "justification": "SOC2 compliance requirement",
            "priority": "Urgent",
        },
        headers={"Authorization": f"Bearer {mgr_token}"},
        timeout=5.0,
    )
    assert oversized.status_code == 201
    oversized_data = oversized.json()
    assert oversized_data["status"] == "Pending"
    assert oversized_data["budget_warning"] is not None
    assert "Budget warning" in oversized_data["budget_warning"]

    # Reject one pending request via MCP to verify reject_purchase_request tool
    async def _reject_via_mcp():
        async with streamable_http_client(f"{base_url}/mcp") as (read_stream, write_stream):
            async with ClientSession(read_stream, write_stream) as session:
                await session.initialize()
                rej = await session.call_tool(
                    "reject_purchase_request",
                    {
                        "request_number": oversized_data["request_number"],
                        "approver_name": "Priya Nair",
                        "comment": "Exceeds remaining IT budget; use cloud WAF instead.",
                    },
                )
                assert not rej.is_error
                rej_data = json.loads(rej.content[0].text)["purchase_request"]
                assert rej_data["status"] == "Rejected"

    anyio.run(_reject_via_mcp)

    # Restart the server process using the exact same SQLite DB and verify persistence
    proc = live_server["proc"]
    proc.terminate()
    proc.wait(timeout=5)

    new_port = _free_port()
    new_url = f"http://127.0.0.1:{new_port}"
    restarted = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(new_port),
        ],
        cwd=str(BACKEND_DIR),
        env=live_server["env"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    live_server["proc"] = restarted
    _wait_for_health(new_url)

    new_token = _login(new_url, "admin@spendflow.demo")
    persisted = httpx.get(
        f"{new_url}/api/requests/{oversized_data['request_number']}",
        headers={"Authorization": f"Bearer {new_token}"},
        timeout=5.0,
    )
    assert persisted.status_code == 200
    assert persisted.json()["status"] == "Rejected"

    dash = httpx.get(
        f"{new_url}/api/analytics/dashboard",
        headers={"Authorization": f"Bearer {new_token}"},
        timeout=5.0,
    )
    assert dash.status_code == 200
    assert dash.json()["summary"]["total_requests"] == 8  # 5 demo + 3 created during tests
