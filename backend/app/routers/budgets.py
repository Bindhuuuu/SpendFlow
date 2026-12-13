"""Department budget endpoints."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import services
from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import User
from app.schemas import BudgetRead, BudgetUpdate

router = APIRouter(prefix="/api/budgets", tags=["Budgets"])


@router.get("", response_model=List[BudgetRead])
def list_budgets(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return services.list_all_department_budgets(db)


@router.get("/{department}", response_model=BudgetRead)
def get_budget(
    department: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    try:
        return services.get_department_budget_summary(db, department)
    except (ValueError, LookupError) as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.put("/{department}", response_model=BudgetRead)
def update_budget(
    department: str,
    payload: BudgetUpdate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_roles("Admin", "Manager")),
):
    try:
        return services.update_department_budget(db, department, payload.allocated_budget)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
