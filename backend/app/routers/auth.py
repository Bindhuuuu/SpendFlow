"""Authentication and demo access endpoints."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import create_access_token, get_current_user, verify_password
from app.config import get_settings
from app.database import get_db
from app.models import User
from app.schemas import DemoAccountInfo, LoginRequest, TokenResponse, UserRead

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    email_norm = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email_norm).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user)
    return TokenResponse(access_token=token, user=UserRead.model_validate(user))


@router.get("/me", response_model=UserRead)
def get_me(current_user: User = Depends(get_current_user)) -> UserRead:
    return UserRead.model_validate(current_user)


@router.get("/demo-accounts", response_model=List[DemoAccountInfo])
def list_demo_accounts(db: Session = Depends(get_db)) -> List[DemoAccountInfo]:
    """Return fictional demo accounts for assignment evaluation."""
    settings = get_settings()
    users = db.query(User).order_by(User.id.asc()).all()
    return [
        DemoAccountInfo(
            name=u.name,
            email=u.email,
            role=u.role,
            department=u.department,
            demo_password=settings.demo_password,
        )
        for u in users
    ]
