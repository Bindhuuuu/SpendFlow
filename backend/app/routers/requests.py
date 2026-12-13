"""Purchase request CRUD and approval workflow endpoints."""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import services
from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import User
from app.schemas import (
    ApprovalActionPayload,
    PurchaseRequestCreate,
    PurchaseRequestRead,
    PurchaseRequestUpdate,
)

router = APIRouter(prefix="/api/requests", tags=["Purchase Requests"])


@router.get("", response_model=List[PurchaseRequestRead])
def list_requests(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    department: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc"),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    try:
        return services.list_purchase_requests(
            db,
            status_filter=status_filter,
            department_filter=department,
            search=search,
            sort_by=sort_by,
            sort_order=sort_order,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("", response_model=PurchaseRequestRead, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: PurchaseRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Employee", "Manager", "Admin")),
):
    return services.create_purchase_request(
        db,
        payload,
        source="web",
        actor_name=current_user.name,
    )


@router.get("/{identifier}", response_model=PurchaseRequestRead)
def get_request(
    identifier: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    try:
        req = services.find_request(db, identifier)
        return services.serialize_purchase_request(db, req)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.patch("/{identifier}", response_model=PurchaseRequestRead)
@router.put("/{identifier}", response_model=PurchaseRequestRead)
def update_request(
    identifier: str,
    payload: PurchaseRequestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Employee", "Manager", "Admin")),
):
    try:
        return services.update_purchase_request(
            db,
            identifier,
            payload,
            actor_name=current_user.name,
        )
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/{identifier}/approve", response_model=PurchaseRequestRead)
def approve_request(
    identifier: str,
    payload: ApprovalActionPayload = ApprovalActionPayload(),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Manager", "Admin")),
):
    try:
        approver = payload.approver_name.strip() if payload.approver_name else current_user.name
        return services.process_approval_action(
            db,
            identifier,
            new_status="Approved",
            approver_name=approver,
            comment=payload.comment,
        )
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/{identifier}/reject", response_model=PurchaseRequestRead)
def reject_request(
    identifier: str,
    payload: ApprovalActionPayload = ApprovalActionPayload(),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Manager", "Admin")),
):
    try:
        approver = payload.approver_name.strip() if payload.approver_name else current_user.name
        return services.process_approval_action(
            db,
            identifier,
            new_status="Rejected",
            approver_name=approver,
            comment=payload.comment,
        )
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
