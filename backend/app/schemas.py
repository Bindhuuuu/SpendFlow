"""Pydantic validation schemas for SpendFlow REST API and shared services."""

from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator

VALID_DEPARTMENTS = ("IT", "HR", "Marketing", "Finance", "Operations", "Sales")
VALID_PRIORITIES = ("Low", "Medium", "High", "Urgent")
VALID_STATUSES = ("Pending", "Approved", "Rejected")
VALID_ROLES = ("Admin", "Manager", "Employee")

_DEPT_LOOKUP = {d.lower(): d for d in VALID_DEPARTMENTS}
_PRIORITY_LOOKUP = {p.lower(): p for p in VALID_PRIORITIES}
_STATUS_LOOKUP = {s.lower(): s for s in VALID_STATUSES}


def normalize_department(value: str) -> str:
    cleaned = value.strip()
    match = _DEPT_LOOKUP.get(cleaned.lower())
    if not match:
        raise ValueError(f"Department must be one of: {', '.join(VALID_DEPARTMENTS)}")
    return match


def normalize_priority(value: str) -> str:
    cleaned = value.strip()
    match = _PRIORITY_LOOKUP.get(cleaned.lower())
    if not match:
        raise ValueError(f"Priority must be one of: {', '.join(VALID_PRIORITIES)}")
    return match


def normalize_status(value: str) -> str:
    cleaned = value.strip()
    match = _STATUS_LOOKUP.get(cleaned.lower())
    if not match:
        raise ValueError(f"Status must be one of: {', '.join(VALID_STATUSES)}")
    return match


class ApprovalHistoryRead(BaseModel):
    id: int
    request_id: int
    action: str
    actor: str
    comment: str
    created_at: datetime

    model_config = {"from_attributes": True}


class PurchaseRequestCreate(BaseModel):
    item_name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(default="", max_length=2000)
    requester_name: str = Field(..., min_length=2, max_length=120)
    department: str
    quantity: int = Field(..., gt=0, le=100000)
    unit_price: float = Field(..., ge=0, le=100000000)
    justification: str = Field(..., min_length=3, max_length=2000)
    priority: str = Field(default="Medium")
    required_date: Optional[date] = None

    @field_validator("item_name", "requester_name", "justification")
    @classmethod
    def strip_required_text(cls, v: str) -> str:
        text = v.strip()
        if not text:
            raise ValueError("Field cannot be blank")
        return text

    @field_validator("description")
    @classmethod
    def strip_description(cls, v: str) -> str:
        return (v or "").strip()

    @field_validator("department")
    @classmethod
    def validate_department(cls, v: str) -> str:
        return normalize_department(v)

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: str) -> str:
        return normalize_priority(v)


class PurchaseRequestUpdate(BaseModel):
    item_name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    requester_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    department: Optional[str] = None
    quantity: Optional[int] = Field(default=None, gt=0, le=100000)
    unit_price: Optional[float] = Field(default=None, ge=0, le=100000000)
    justification: Optional[str] = Field(default=None, min_length=3, max_length=2000)
    priority: Optional[str] = None
    required_date: Optional[date] = None

    @field_validator("item_name", "requester_name", "justification")
    @classmethod
    def strip_optional_text(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        text = v.strip()
        if not text:
            raise ValueError("Field cannot be blank")
        return text

    @field_validator("department")
    @classmethod
    def validate_department(cls, v: Optional[str]) -> Optional[str]:
        return normalize_department(v) if v is not None else None

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: Optional[str]) -> Optional[str]:
        return normalize_priority(v) if v is not None else None


class PurchaseRequestRead(BaseModel):
    id: int
    request_number: str
    item_name: str
    description: str
    requester_name: str
    department: str
    quantity: int
    unit_price: float
    total_amount: float
    justification: str
    priority: str
    required_date: date
    status: str
    is_demo: bool
    source: str
    created_at: datetime
    updated_at: datetime
    budget_warning: Optional[str] = None
    approval_history: List[ApprovalHistoryRead] = []

    model_config = {"from_attributes": True}


class ApprovalActionPayload(BaseModel):
    comment: str = Field(default="", max_length=1000)
    approver_name: Optional[str] = Field(default=None, max_length=120)


class BudgetRead(BaseModel):
    id: int
    department: str
    allocated_budget: float
    approved_spending: float
    pending_spending: float
    available_budget: float
    utilization_percentage: float
    exceeded: bool
    updated_at: datetime


class BudgetUpdate(BaseModel):
    allocated_budget: float = Field(..., ge=0, le=1000000000)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=180)
    password: str = Field(..., min_length=1, max_length=200)


class UserRead(BaseModel):
    id: int
    name: str
    email: str
    role: str
    department: str

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class DemoAccountInfo(BaseModel):
    name: str
    email: str
    role: str
    department: str
    demo_password: str
