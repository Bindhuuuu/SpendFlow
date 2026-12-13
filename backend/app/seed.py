"""Initial demo seed data for SpendFlow (runs idempotently on empty database)."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.auth import hash_password
from app.config import get_settings
from app.models import ApprovalHistory, DepartmentBudget, PurchaseRequest, User


def seed_database(db: Session) -> None:
    """Populate initial demo users, department budgets, and 5 sample purchase requests if empty."""
    settings = get_settings()

    if db.query(User).count() == 0:
        demo_users = [
            User(
                name="Priya Nair",
                email="admin@spendflow.demo",
                password_hash=hash_password(settings.demo_password),
                role="Admin",
                department="Finance",
            ),
            User(
                name="Arjun Mehta",
                email="manager@spendflow.demo",
                password_hash=hash_password(settings.demo_password),
                role="Manager",
                department="Operations",
            ),
            User(
                name="Rahul Sharma",
                email="employee@spendflow.demo",
                password_hash=hash_password(settings.demo_password),
                role="Employee",
                department="IT",
            ),
        ]
        db.add_all(demo_users)
        db.flush()

    if db.query(DepartmentBudget).count() == 0:
        now = datetime.now(timezone.utc)
        budgets = [
            DepartmentBudget(department="IT", allocated_budget=500000.0, created_at=now, updated_at=now),
            DepartmentBudget(department="Marketing", allocated_budget=250000.0, created_at=now, updated_at=now),
            DepartmentBudget(department="Operations", allocated_budget=200000.0, created_at=now, updated_at=now),
            DepartmentBudget(department="HR", allocated_budget=150000.0, created_at=now, updated_at=now),
            DepartmentBudget(department="Finance", allocated_budget=200000.0, created_at=now, updated_at=now),
            DepartmentBudget(department="Sales", allocated_budget=300000.0, created_at=now, updated_at=now),
        ]
        db.add_all(budgets)
        db.flush()

    if db.query(PurchaseRequest).count() == 0:
        now = datetime.now(timezone.utc)
        today = date.today()
        demo_requests = [
            {
                "request_number": "PR-1001",
                "item_name": "Five laptops",
                "description": "14-inch developer laptops (16GB RAM, 512GB SSD) for engineering onboarding batch.",
                "requester_name": "Rahul Sharma",
                "department": "IT",
                "quantity": 5,
                "unit_price": 60000.0,
                "total_amount": 300000.0,
                "justification": "New engineering hires joining next Monday require development workstations.",
                "priority": "High",
                "required_date": today + timedelta(days=5),
                "status": "Pending",
                "created_at": now - timedelta(days=4),
                "history": [
                    ("Created", "Rahul Sharma", "Demo sample request submitted for IT onboarding.", now - timedelta(days=4)),
                ],
            },
            {
                "request_number": "PR-1002",
                "item_name": "Marketing software subscription",
                "description": "Annual CRM & email campaign automation suite license for 8 marketing seats.",
                "requester_name": "Ananya Verma",
                "department": "Marketing",
                "quantity": 1,
                "unit_price": 45000.0,
                "total_amount": 45000.0,
                "justification": "Needed to run Q1 lead-generation and customer lifecycle campaigns.",
                "priority": "Medium",
                "required_date": today + timedelta(days=2),
                "status": "Approved",
                "created_at": now - timedelta(days=35),
                "history": [
                    ("Created", "Ananya Verma", "Demo sample request submitted for marketing suite.", now - timedelta(days=35)),
                    ("Approved", "Arjun Mehta", "Approved within Marketing Q1 software budget.", now - timedelta(days=33)),
                ],
            },
            {
                "request_number": "PR-1003",
                "item_name": "Office furniture",
                "description": "Ergonomic conference chairs and modular standing tables for annex wing.",
                "requester_name": "Vikram Joshi",
                "department": "Operations",
                "quantity": 5,
                "unit_price": 15000.0,
                "total_amount": 75000.0,
                "justification": "Upgrade seating in secondary meeting room.",
                "priority": "Low",
                "required_date": today + timedelta(days=14),
                "status": "Rejected",
                "created_at": now - timedelta(days=18),
                "history": [
                    ("Created", "Vikram Joshi", "Demo sample request submitted for office furniture.", now - timedelta(days=18)),
                    ("Rejected", "Arjun Mehta", "Deferred to next quarter until office expansion is finalized.", now - timedelta(days=16)),
                ],
            },
            {
                "request_number": "PR-1004",
                "item_name": "Cloud infrastructure",
                "description": "Production Kubernetes cluster, managed PostgreSQL, and staging cloud credits.",
                "requester_name": "Karan Patel",
                "department": "IT",
                "quantity": 1,
                "unit_price": 120000.0,
                "total_amount": 120000.0,
                "justification": "Scale production workloads and maintain high-availability backups.",
                "priority": "Urgent",
                "required_date": today + timedelta(days=3),
                "status": "Pending",
                "created_at": now - timedelta(days=2),
                "history": [
                    ("Created", "Karan Patel", "Demo sample request submitted for cloud hosting renewal.", now - timedelta(days=2)),
                ],
            },
            {
                "request_number": "PR-1005",
                "item_name": "Employee training",
                "description": "Compliance, security awareness, and leadership certification seats for 10 staff.",
                "requester_name": "Sneha Kapoor",
                "department": "HR",
                "quantity": 10,
                "unit_price": 3000.0,
                "total_amount": 30000.0,
                "justification": "Mandatory annual security training and manager upskilling.",
                "priority": "Medium",
                "required_date": today + timedelta(days=10),
                "status": "Approved",
                "created_at": now - timedelta(days=10),
                "history": [
                    ("Created", "Sneha Kapoor", "Demo sample request submitted for HR training program.", now - timedelta(days=10)),
                    ("Approved", "Priya Nair", "Approved for annual team training allocation.", now - timedelta(days=9)),
                ],
            },
        ]

        for item in demo_requests:
            history_items = item.pop("history")
            req = PurchaseRequest(
                **item,
                is_demo=True,
                source="demo",
                updated_at=history_items[-1][3],
            )
            db.add(req)
            db.flush()
            for action, actor, comment, ts in history_items:
                db.add(
                    ApprovalHistory(
                        request_id=req.id,
                        action=action,
                        actor=actor,
                        comment=comment,
                        created_at=ts,
                    )
                )

    db.commit()
