"""Shared business logic for SpendFlow REST API and MCP tools."""

from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models import ApprovalHistory, DepartmentBudget, PurchaseRequest
from app.schemas import (
    VALID_DEPARTMENTS,
    PurchaseRequestCreate,
    PurchaseRequestUpdate,
    normalize_department,
    normalize_status,
)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def format_inr(amount: float) -> str:
    return f"₹{amount:,.2f}"


def generate_request_number(db: Session) -> str:
    """Generate sequential request numbers like PR-1001."""
    existing_numbers = db.query(PurchaseRequest.request_number).all()
    max_num = 1000
    for (req_num,) in existing_numbers:
        if req_num and req_num.startswith("PR-"):
            suffix = req_num.split("PR-", 1)[1]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return f"PR-{max_num + 1}"


def find_request(db: Session, identifier: str | int) -> PurchaseRequest:
    """Locate a purchase request by request_number (e.g. PR-1001) or numeric ID."""
    query = db.query(PurchaseRequest).options(joinedload(PurchaseRequest.approval_history))
    ident_str = str(identifier).strip()

    req = query.filter(func.upper(PurchaseRequest.request_number) == ident_str.upper()).first()
    if req:
        return req

    if ident_str.isdigit():
        req = query.filter(PurchaseRequest.id == int(ident_str)).first()
        if req:
            return req

    raise LookupError(f"Purchase request '{identifier}' not found.")


def get_department_budget_summary(db: Session, department: str) -> Dict[str, Any]:
    """Compute allocated, approved, pending, and available budget for a department."""
    norm_dept = normalize_department(department)
    budget_row = db.query(DepartmentBudget).filter(DepartmentBudget.department == norm_dept).first()
    if not budget_row:
        raise LookupError(f"Budget configuration for department '{norm_dept}' not found.")

    approved_spending = float(
        db.query(func.coalesce(func.sum(PurchaseRequest.total_amount), 0.0))
        .filter(PurchaseRequest.department == norm_dept, PurchaseRequest.status == "Approved")
        .scalar()
        or 0.0
    )
    pending_spending = float(
        db.query(func.coalesce(func.sum(PurchaseRequest.total_amount), 0.0))
        .filter(PurchaseRequest.department == norm_dept, PurchaseRequest.status == "Pending")
        .scalar()
        or 0.0
    )
    allocated = float(budget_row.allocated_budget)
    available = round(allocated - approved_spending, 2)
    utilization = round((approved_spending / allocated) * 100, 1) if allocated > 0 else 0.0

    return {
        "id": budget_row.id,
        "department": norm_dept,
        "allocated_budget": round(allocated, 2),
        "approved_spending": round(approved_spending, 2),
        "pending_spending": round(pending_spending, 2),
        "available_budget": available,
        "utilization_percentage": utilization,
        "exceeded": available < 0,
        "updated_at": budget_row.updated_at,
    }


def list_all_department_budgets(db: Session) -> List[Dict[str, Any]]:
    return [get_department_budget_summary(db, dept) for dept in VALID_DEPARTMENTS]


def update_department_budget(db: Session, department: str, allocated_budget: float) -> Dict[str, Any]:
    norm_dept = normalize_department(department)
    if allocated_budget < 0:
        raise ValueError("Allocated budget must be zero or positive.")

    row = db.query(DepartmentBudget).filter(DepartmentBudget.department == norm_dept).first()
    if not row:
        row = DepartmentBudget(department=norm_dept, allocated_budget=round(allocated_budget, 2))
        db.add(row)
    else:
        row.allocated_budget = round(allocated_budget, 2)
        row.updated_at = utc_now()

    db.commit()
    return get_department_budget_summary(db, norm_dept)


def compute_budget_warning(db: Session, request: PurchaseRequest) -> Optional[str]:
    """Return a clear budget warning if a pending/active request exceeds available department budget."""
    try:
        budget = get_department_budget_summary(db, request.department)
    except LookupError:
        return None

    available = budget["available_budget"]
    if request.status == "Pending" and request.total_amount > available:
        over_by = round(request.total_amount - max(available, 0.0), 2)
        return (
            f"Budget warning: Request amount ({format_inr(request.total_amount)}) exceeds "
            f"{request.department} available budget ({format_inr(available)}) by {format_inr(over_by)}."
        )
    if request.status == "Approved" and available < 0:
        return (
            f"Budget exceeded: {request.department} approved spending exceeds allocated budget "
            f"by {format_inr(abs(available))}."
        )
    return None


def serialize_purchase_request(db: Session, req: PurchaseRequest) -> Dict[str, Any]:
    return {
        "id": req.id,
        "request_number": req.request_number,
        "item_name": req.item_name,
        "description": req.description,
        "requester_name": req.requester_name,
        "department": req.department,
        "quantity": req.quantity,
        "unit_price": round(float(req.unit_price), 2),
        "total_amount": round(float(req.total_amount), 2),
        "justification": req.justification,
        "priority": req.priority,
        "required_date": req.required_date,
        "status": req.status,
        "is_demo": req.is_demo,
        "source": req.source,
        "created_at": req.created_at,
        "updated_at": req.updated_at,
        "budget_warning": compute_budget_warning(db, req),
        "approval_history": [
            {
                "id": h.id,
                "request_id": h.request_id,
                "action": h.action,
                "actor": h.actor,
                "comment": h.comment,
                "created_at": h.created_at,
            }
            for h in req.approval_history
        ],
    }


def create_purchase_request(
    db: Session,
    payload: PurchaseRequestCreate,
    *,
    source: str = "web",
    actor_name: Optional[str] = None,
) -> Dict[str, Any]:
    req_number = generate_request_number(db)
    total_amount = round(payload.quantity * payload.unit_price, 2)
    req_date = payload.required_date or (date.today() + timedelta(days=7))
    now = utc_now()

    req = PurchaseRequest(
        request_number=req_number,
        item_name=payload.item_name,
        description=payload.description,
        requester_name=payload.requester_name,
        department=payload.department,
        quantity=payload.quantity,
        unit_price=round(payload.unit_price, 2),
        total_amount=total_amount,
        justification=payload.justification,
        priority=payload.priority,
        required_date=req_date,
        status="Pending",
        is_demo=False,
        source=source,
        created_at=now,
        updated_at=now,
    )
    db.add(req)
    db.flush()

    actor = actor_name or payload.requester_name
    origin_note = "Submitted via Claude MCP integration." if source == "claude_mcp" else "Submitted via SpendFlow web portal."
    db.add(
        ApprovalHistory(
            request_id=req.id,
            action="Created",
            actor=actor,
            comment=origin_note,
            created_at=now,
        )
    )
    db.commit()
    db.refresh(req)
    return serialize_purchase_request(db, find_request(db, req.request_number))


def list_purchase_requests(
    db: Session,
    *,
    status_filter: Optional[str] = None,
    department_filter: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> List[Dict[str, Any]]:
    query = db.query(PurchaseRequest).options(joinedload(PurchaseRequest.approval_history))

    if status_filter and status_filter.lower() != "all":
        norm_status = normalize_status(status_filter)
        query = query.filter(PurchaseRequest.status == norm_status)

    if department_filter and department_filter.lower() != "all":
        norm_dept = normalize_department(department_filter)
        query = query.filter(PurchaseRequest.department == norm_dept)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            PurchaseRequest.item_name.ilike(term)
            | PurchaseRequest.request_number.ilike(term)
            | PurchaseRequest.requester_name.ilike(term)
            | PurchaseRequest.department.ilike(term)
            | PurchaseRequest.justification.ilike(term)
        )

    sort_columns = {
        "created_at": PurchaseRequest.created_at,
        "total_amount": PurchaseRequest.total_amount,
        "priority": PurchaseRequest.priority,
        "required_date": PurchaseRequest.required_date,
        "request_number": PurchaseRequest.request_number,
        "status": PurchaseRequest.status,
    }
    col = sort_columns.get(sort_by, PurchaseRequest.created_at)
    query = query.order_by(col.asc() if sort_order.lower() == "asc" else col.desc())

    rows = query.all()
    return [serialize_purchase_request(db, r) for r in rows]


def update_purchase_request(
    db: Session,
    identifier: str | int,
    payload: PurchaseRequestUpdate,
    *,
    actor_name: str = "SpendFlow User",
) -> Dict[str, Any]:
    req = find_request(db, identifier)

    updates = payload.model_dump(exclude_unset=True, exclude_none=True)
    if not updates:
        raise ValueError("Provide at least one field to update.")

    changed_fields: List[str] = []
    for field, value in updates.items():
        if getattr(req, field) != value:
            setattr(req, field, value)
            changed_fields.append(field)

    req.total_amount = round(int(req.quantity) * float(req.unit_price), 2)
    req.updated_at = utc_now()

    if changed_fields:
        db.add(
            ApprovalHistory(
                request_id=req.id,
                action="Updated",
                actor=actor_name,
                comment=f"Updated fields: {', '.join(changed_fields)}.",
                created_at=req.updated_at,
            )
        )

    db.commit()
    return serialize_purchase_request(db, find_request(db, req.request_number))


def process_approval_action(
    db: Session,
    identifier: str | int,
    *,
    new_status: str,
    approver_name: str,
    comment: str = "",
) -> Dict[str, Any]:
    if new_status not in ("Approved", "Rejected"):
        raise ValueError("Approval action must be 'Approved' or 'Rejected'.")

    req = find_request(db, identifier)
    if req.status != "Pending":
        raise ValueError(
            f"Only Pending requests can be {new_status.lower()}. "
            f"{req.request_number} is currently '{req.status}'."
        )

    now = utc_now()
    req.status = new_status
    req.updated_at = now

    default_comment = (
        "Approved for procurement." if new_status == "Approved" else "Rejected during review."
    )
    db.add(
        ApprovalHistory(
            request_id=req.id,
            action=new_status,
            actor=approver_name.strip() or "Finance Manager",
            comment=(comment or "").strip() or default_comment,
            created_at=now,
        )
    )
    db.commit()
    return serialize_purchase_request(db, find_request(db, req.request_number))


def get_spending_summary(db: Session, department: Optional[str] = None) -> Dict[str, Any]:
    query = db.query(PurchaseRequest)
    norm_dept = None
    if department and department.lower() != "all":
        norm_dept = normalize_department(department)
        query = query.filter(PurchaseRequest.department == norm_dept)

    requests = query.order_by(PurchaseRequest.created_at.desc()).all()

    total_requests = len(requests)
    pending_count = sum(1 for r in requests if r.status == "Pending")
    approved_count = sum(1 for r in requests if r.status == "Approved")
    rejected_count = sum(1 for r in requests if r.status == "Rejected")

    total_requested_amount = round(sum(r.total_amount for r in requests), 2)
    approved_amount = round(sum(r.total_amount for r in requests if r.status == "Approved"), 2)
    pending_amount = round(sum(r.total_amount for r in requests if r.status == "Pending"), 2)
    rejected_amount = round(sum(r.total_amount for r in requests if r.status == "Rejected"), 2)

    dept_map: Dict[str, Dict[str, float | int]] = {}
    target_depts = [norm_dept] if norm_dept else list(VALID_DEPARTMENTS)
    for dept in target_depts:
        dept_map[dept] = {
            "department": dept,
            "request_count": 0,
            "approved_amount": 0.0,
            "pending_amount": 0.0,
            "rejected_amount": 0.0,
            "total_requested_amount": 0.0,
        }

    for r in requests:
        bucket = dept_map[r.department]
        bucket["request_count"] += 1
        bucket["total_requested_amount"] = round(float(bucket["total_requested_amount"]) + r.total_amount, 2)
        if r.status == "Approved":
            bucket["approved_amount"] = round(float(bucket["approved_amount"]) + r.total_amount, 2)
        elif r.status == "Pending":
            bucket["pending_amount"] = round(float(bucket["pending_amount"]) + r.total_amount, 2)
        elif r.status == "Rejected":
            bucket["rejected_amount"] = round(float(bucket["rejected_amount"]) + r.total_amount, 2)

    return {
        "department_scope": norm_dept or "All Departments",
        "total_requests": total_requests,
        "pending_count": pending_count,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "total_requested_amount": total_requested_amount,
        "approved_amount": approved_amount,
        "pending_amount": pending_amount,
        "rejected_amount": rejected_amount,
        "department_breakdown": list(dept_map.values()),
    }


def get_dashboard_analytics(db: Session) -> Dict[str, Any]:
    summary = get_spending_summary(db)
    budgets = list_all_department_budgets(db)
    budget_by_dept = {b["department"]: b for b in budgets}

    all_requests = (
        db.query(PurchaseRequest)
        .options(joinedload(PurchaseRequest.approval_history))
        .order_by(PurchaseRequest.created_at.desc())
        .all()
    )

    monthly_buckets: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"month": "", "approved": 0.0, "pending": 0.0, "rejected": 0.0, "total": 0.0}
    )
    for req in sorted(all_requests, key=lambda x: x.created_at):
        month_key = req.created_at.strftime("%Y-%m")
        month_label = req.created_at.strftime("%b %Y")
        bucket = monthly_buckets[month_key]
        bucket["month"] = month_label
        bucket["total"] = round(bucket["total"] + req.total_amount, 2)
        if req.status == "Approved":
            bucket["approved"] = round(bucket["approved"] + req.total_amount, 2)
        elif req.status == "Pending":
            bucket["pending"] = round(bucket["pending"] + req.total_amount, 2)
        elif req.status == "Rejected":
            bucket["rejected"] = round(bucket["rejected"] + req.total_amount, 2)

    department_spending = []
    for row in summary["department_breakdown"]:
        dept = row["department"]
        b = budget_by_dept.get(dept, {})
        department_spending.append(
            {
                **row,
                "allocated_budget": b.get("allocated_budget", 0.0),
                "available_budget": b.get("available_budget", 0.0),
                "utilization_percentage": b.get("utilization_percentage", 0.0),
            }
        )

    status_overview = [
        {"status": "Approved", "count": summary["approved_count"], "amount": summary["approved_amount"]},
        {"status": "Pending", "count": summary["pending_count"], "amount": summary["pending_amount"]},
        {"status": "Rejected", "count": summary["rejected_count"], "amount": summary["rejected_amount"]},
    ]

    recent_requests = [serialize_purchase_request(db, r) for r in all_requests[:8]]
    budget_warnings = [
        {"request_number": r["request_number"], "item_name": r["item_name"], "warning": r["budget_warning"]}
        for r in (serialize_purchase_request(db, req) for req in all_requests)
        if r["budget_warning"]
    ]

    return {
        "summary": summary,
        "department_spending": department_spending,
        "monthly_spending": list(monthly_buckets.values()),
        "status_overview": status_overview,
        "recent_requests": recent_requests,
        "budgets": budgets,
        "budget_warnings": budget_warnings,
    }
