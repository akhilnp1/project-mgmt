from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException, status
from typing import Optional
from app.models.task import Task, TaskStatus
from app.models.user import User
from app.models.project import Project
from app.schemas.schemas import TaskCreate, TaskUpdate, TaskAssign, TaskStatusUpdate


class TaskService:
    def _validate_project(self, db: Session, project_id: int) -> Project:
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        return project

    def _validate_user(self, db: Session, user_id: int) -> User:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        return user

    def create_task(self, db: Session, data: TaskCreate, current_user) -> Task:
        self._validate_project(db, data.project_id)
        if data.assigned_to:
            self._validate_user(db, data.assigned_to)

        task = Task(
            title=data.title,
            description=data.description,
            project_id=data.project_id,
            assigned_to=data.assigned_to,
            due_date=data.due_date,
            status=data.status,
        )
        db.add(task)
        db.commit()
        db.refresh(task)
        # Load relationships
        db.refresh(task, ["assignee"])
        return task

    def get_task(self, db: Session, task_id: int) -> Task:
        task = (
            db.query(Task)
            .options(joinedload(Task.assignee))
            .filter(Task.id == task_id)
            .first()
        )
        if not task:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
        return task

    def list_tasks(
        self,
        db: Session,
        project_id: Optional[int] = None,
        status: Optional[TaskStatus] = None,
        assigned_to: Optional[int] = None,
        page: int = 1,
        page_size: int = 20,
    ):
        query = db.query(Task).options(joinedload(Task.assignee))

        if project_id is not None:
            query = query.filter(Task.project_id == project_id)
        if status is not None:
            query = query.filter(Task.status == status)
        if assigned_to is not None:
            query = query.filter(Task.assigned_to == assigned_to)

        total = query.count()
        tasks = query.offset((page - 1) * page_size).limit(page_size).all()
        return total, tasks

    def assign_task(self, db: Session, task_id: int, data: TaskAssign) -> Task:
        task = self.get_task(db, task_id)
        if data.assigned_to:
            self._validate_user(db, data.assigned_to)
        task.assigned_to = data.assigned_to
        db.commit()
        db.refresh(task)
        return task

    def update_status(self, db: Session, task_id: int, data: TaskStatusUpdate) -> Task:
        task = self.get_task(db, task_id)
        task.status = data.status
        db.commit()
        db.refresh(task)
        return task

    def update_task(self, db: Session, task_id: int, data: TaskUpdate, current_user) -> Task:
        task = self.get_task(db, task_id)
        if data.assigned_to:
            self._validate_user(db, data.assigned_to)
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(task, field, value)
        db.commit()
        db.refresh(task)
        return task

    def delete_task(self, db: Session, task_id: int, current_user) -> None:
        task = self.get_task(db, task_id)
        if current_user.role != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin only")
        db.delete(task)
        db.commit()


task_service = TaskService()
