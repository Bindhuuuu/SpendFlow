"""SpendFlow MCP Server using the official Python MCP SDK (Streamable HTTP transport)."""

from __future__ import annotations

import json
import os
from datetime import date
from typing import Any, Dict, Optional

from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.server.transport_security import TransportSecuritySettings
from pydantic import ValidationError

from app import services
from app.database import SessionLocal
from app.schemas import PurchaseRequestCreate, PurchaseRequestUpdate


def _format_json(data: Any) -> str:
    return json.dumps(data, indent=2, default=str)


def _parse_optional_date(value: Optional[str]) -> Optional[date]:
    if value is None or not str(value).strip():
        return None
    try:
        return date.fromisoformat(str(value).strip())
    except ValueError as exc:
        raise ValueError(f"Invalid required_date '{value}'. Expected YYYY-MM-DD format.") from exc


mcp_server = MCPServer(
    name="SpendFlow",
    title="SpendFlow Purchase & Spend Management MCP",
    version="1.0.0",
    instructions=(
        "You are connected to SpendFlow, a business purchase request and approval management platform. "
        "Use these tools to create purchase requests, inspect or update existing requests, "
        "approve or reject pending requests, check department budgets, and review spending summaries. "
        "All changes are persisted directly in SpendFlow's database and appear immediately in the web dashboard."
    ),
)


@mcp_server.tool()
def create_purchase_request(
    item_name: str,
    requester_name: str,
    department: str,
    quantity: int,
    unit_price: float,
    justification: str,
    description: str = "",
    priority: str = "Medium",
    required_date: Optional[str] = None,
) -> str:
    """Create a new purchase request in SpendFlow and save it to the database.

    Args:
        item_name: Short name of the item or service being requested (e.g., "5 Laptops").
        requester_name: Full name of the employee requesting the purchase.
        department: One of IT, HR, Marketing, Finance, Operations, or Sales.
        quantity: Positive integer quantity requested.
        unit_price: Price per single unit in INR (e.g., if 5 laptops cost ₹3,00,000 total, pass quantity=5 and unit_price=60000).
        justification: Business reason explaining why this purchase is needed.
        description: Optional detailed specification or description of the item/service.
        priority: Urgency level - one of Low, Medium, High, or Urgent.
        required_date: Optional target delivery date in YYYY-MM-DD format.
    """
    db = SessionLocal()
    try:
        parsed_date = _parse_optional_date(required_date)
        payload = PurchaseRequestCreate(
            item_name=item_name,
            description=description,
            requester_name=requester_name,
            department=department,
            quantity=quantity,
            unit_price=unit_price,
            justification=justification,
            priority=priority,
            required_date=parsed_date,
        )
        created = services.create_purchase_request(
            db,
            payload,
            source="claude_mcp",
            actor_name=f"{payload.requester_name} (via Claude)",
        )
        return _format_json(
            {
                "success": True,
                "message": (
                    f"Created purchase request {created['request_number']} for {created['item_name']} "
                    f"(Total: ₹{created['total_amount']:,.2f}, Department: {created['department']}, Status: {created['status']})."
                ),
                "purchase_request": created,
            }
        )
    except (ValueError, ValidationError) as exc:
        raise ToolError(f"Validation error creating purchase request: {exc}") from exc
    finally:
        db.close()


@mcp_server.tool()
def list_purchase_requests(
    status: Optional[str] = None,
    department: Optional[str] = None,
) -> str:
    """List purchase requests stored in SpendFlow, optionally filtered by status or department.

    Args:
        status: Optional filter - Pending, Approved, or Rejected.
        department: Optional filter - IT, HR, Marketing, Finance, Operations, or Sales.
    """
    db = SessionLocal()
    try:
        items = services.list_purchase_requests(
            db,
            status_filter=status,
            department_filter=department,
        )
        return _format_json(
            {
                "success": True,
                "count": len(items),
                "filters": {"status": status, "department": department},
                "purchase_requests": items,
            }
        )
    except ValueError as exc:
        raise ToolError(str(exc)) from exc
    finally:
        db.close()


@mcp_server.tool()
def get_purchase_request(request_number: str) -> str:
    """Retrieve complete details and approval history for a single purchase request.

    Args:
        request_number: The SpendFlow request identifier, such as PR-1001.
    """
    db = SessionLocal()
    try:
        req = services.find_request(db, request_number)
        serialized = services.serialize_purchase_request(db, req)
        return _format_json({"success": True, "purchase_request": serialized})
    except (ValueError, LookupError) as exc:
        raise ToolError(str(exc)) from exc
    finally:
        db.close()


@mcp_server.tool()
def update_purchase_request(
    request_number: str,
    item_name: Optional[str] = None,
    description: Optional[str] = None,
    requester_name: Optional[str] = None,
    department: Optional[str] = None,
    quantity: Optional[int] = None,
    unit_price: Optional[float] = None,
    justification: Optional[str] = None,
    priority: Optional[str] = None,
    required_date: Optional[str] = None,
) -> str:
    """Update fields on an existing purchase request in the database and recalculate total amount.

    Args:
        request_number: Request identifier (e.g., PR-1001) to update.
        item_name: Updated item name.
        description: Updated item description.
        requester_name: Updated requester name.
        department: Updated department (IT, HR, Marketing, Finance, Operations, Sales).
        quantity: Updated quantity (must be > 0).
        unit_price: Updated unit price in INR (must be >= 0).
        justification: Updated business justification.
        priority: Updated priority (Low, Medium, High, Urgent).
        required_date: Updated target date in YYYY-MM-DD format.
    """
    db = SessionLocal()
    try:
        parsed_date = _parse_optional_date(required_date) if required_date is not None else None
        payload = PurchaseRequestUpdate(
            item_name=item_name,
            description=description,
            requester_name=requester_name,
            department=department,
            quantity=quantity,
            unit_price=unit_price,
            justification=justification,
            priority=priority,
            required_date=parsed_date,
        )
        updated = services.update_purchase_request(
            db,
            request_number,
            payload,
            actor_name="Claude MCP",
        )
        return _format_json(
            {
                "success": True,
                "message": (
                    f"Updated {updated['request_number']}. New total amount is ₹{updated['total_amount']:,.2f}."
                ),
                "purchase_request": updated,
            }
        )
    except (ValueError, LookupError, ValidationError) as exc:
        raise ToolError(str(exc)) from exc
    finally:
        db.close()


@mcp_server.tool()
def approve_purchase_request(
    request_number: str,
    approver_name: str,
    comment: str = "",
) -> str:
    """Approve a Pending purchase request and record an entry in its approval history.

    Args:
        request_number: Request identifier (e.g., PR-1001).
        approver_name: Name of the manager or admin approving the request.
        comment: Optional approval note or condition.
    """
    db = SessionLocal()
    try:
        updated = services.process_approval_action(
            db,
            request_number,
            new_status="Approved",
            approver_name=approver_name,
            comment=comment,
        )
        return _format_json(
            {
                "success": True,
                "message": f"Approved {updated['request_number']} ({updated['item_name']}) by {approver_name}.",
                "purchase_request": updated,
            }
        )
    except (ValueError, LookupError) as exc:
        raise ToolError(str(exc)) from exc
    finally:
        db.close()


@mcp_server.tool()
def reject_purchase_request(
    request_number: str,
    approver_name: str,
    comment: str = "",
) -> str:
    """Reject a Pending purchase request and record an entry in its approval history.

    Args:
        request_number: Request identifier (e.g., PR-1001).
        approver_name: Name of the manager or admin rejecting the request.
        comment: Reason for rejection.
    """
    db = SessionLocal()
    try:
        updated = services.process_approval_action(
            db,
            request_number,
            new_status="Rejected",
            approver_name=approver_name,
            comment=comment,
        )
        return _format_json(
            {
                "success": True,
                "message": f"Rejected {updated['request_number']} ({updated['item_name']}) by {approver_name}.",
                "purchase_request": updated,
            }
        )
    except (ValueError, LookupError) as exc:
        raise ToolError(str(exc)) from exc
    finally:
        db.close()


@mcp_server.tool()
def get_department_budget(department: str) -> str:
    """Get allocated budget, approved spending, pending spending, and available balance for a department.

    Args:
        department: One of IT, HR, Marketing, Finance, Operations, or Sales.
    """
    db = SessionLocal()
    try:
        summary = services.get_department_budget_summary(db, department)
        return _format_json({"success": True, "budget": summary})
    except (ValueError, LookupError) as exc:
        raise ToolError(str(exc)) from exc
    finally:
        db.close()


@mcp_server.tool()
def get_spending_summary(department: Optional[str] = None) -> str:
    """Return actual spending statistics across SpendFlow or for a specific department.

    Args:
        department: Optional department name (IT, HR, Marketing, Finance, Operations, Sales).
    """
    db = SessionLocal()
    try:
        summary = services.get_spending_summary(db, department=department)
        return _format_json({"success": True, "spending_summary": summary})
    except ValueError as exc:
        raise ToolError(str(exc)) from exc
    finally:
        db.close()


def create_mcp_asgi_app(streamable_http_path: str = "/mcp"):
    """Build the Streamable HTTP Starlette app for SpendFlow MCP."""
    allowed_hosts_raw = os.getenv("MCP_ALLOWED_HOSTS", "").strip()
    if allowed_hosts_raw:
        allowed_hosts = [h.strip() for h in allowed_hosts_raw.split(",") if h.strip()]
        security = TransportSecuritySettings(
            enable_dns_rebinding_protection=True,
            allowed_hosts=allowed_hosts,
            allowed_origins=["*"],
        )
    else:
        # Allow remote HTTPS connectors (e.g., Render + Claude remote MCP) while preserving standard HTTP validation.
        security = TransportSecuritySettings(enable_dns_rebinding_protection=False)

    return mcp_server.streamable_http_app(
        streamable_http_path=streamable_http_path,
        json_response=False,
        stateless_http=False,
        transport_security=security,
    )


if __name__ == "__main__":
    import uvicorn

    from app.database import Base, engine
    from app.seed import seed_database

    Base.metadata.create_all(bind=engine)
    with SessionLocal() as session:
        seed_database(session)

    host = os.getenv("MCP_HOST", "0.0.0.0")
    port = int(os.getenv("MCP_PORT", "8001"))
    uvicorn.run(create_mcp_asgi_app("/mcp"), host=host, port=port)
