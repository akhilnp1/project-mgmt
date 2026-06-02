from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.db.session import get_db
from app.schemas.schemas import (
    TaskCreate, TaskUpdate, TaskAssign, TaskStatusUpdate,
    TaskResponse, PaginatedResponse
)
from app.models.task import TaskStatus
from app.services.task_service import task_service
from app.core.security import get_current_user
import math

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.post("", response_model=TaskResponse, status_code=201)
def create_task(
    data: TaskCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return task_service.create_task(db, data, current_user)


@router.get("", response_model=PaginatedResponse)
def list_tasks(
    project_id: Optional[int] = Query(None),
    status: Optional[TaskStatus] = Query(None),
    assigned_to: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    total, tasks = task_service.list_tasks(db, project_id, status, assigned_to, page, page_size)
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": math.ceil(total / page_size) if total else 0,
        "items": [TaskResponse.model_validate(t) for t in tasks],
    }


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    return task_service.get_task(db, task_id)


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return task_service.update_task(db, task_id, data, current_user)


@router.patch("/{task_id}/assign", response_model=TaskResponse)
def assign_task(
    task_id: int,
    data: TaskAssign,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    return task_service.assign_task(db, task_id, data)


@router.patch("/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: int,
    data: TaskStatusUpdate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    return task_service.update_status(db, task_id, data)


@router.delete("/{task_id}", status_code=204)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    task_service.delete_task(db, task_id, current_user)
