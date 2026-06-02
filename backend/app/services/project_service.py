from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from fastapi import HTTPException, status
from app.models.project import Project
from app.models.task import Task
from app.schemas.schemas import ProjectCreate, ProjectUpdate


class ProjectService:
    def create_project(self, db: Session, data: ProjectCreate, user_id: int) -> Project:
        project = Project(
            name=data.name,
            description=data.description,
            created_by=user_id,
        )
        db.add(project)
        db.commit()
        db.refresh(project)
        db.refresh(project, ["creator"])
        return project

    def get_project(self, db: Session, project_id: int) -> Project:
        project = (
            db.query(Project)
            .options(joinedload(Project.creator))
            .filter(Project.id == project_id)
            .first()
        )
        if not project:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        return project

    def list_projects(self, db: Session, page: int = 1, page_size: int = 20):
        total = db.query(Project).count()
        projects = (
            db.query(Project)
            .options(joinedload(Project.creator))
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        # Attach task counts
        project_ids = [p.id for p in projects]
        counts = (
            db.query(Task.project_id, func.count(Task.id).label("cnt"))
            .filter(Task.project_id.in_(project_ids))
            .group_by(Task.project_id)
            .all()
        )
        count_map = {c.project_id: c.cnt for c in counts}
        for p in projects:
            p.task_count = count_map.get(p.id, 0)
        return total, projects

    def update_project(
        self, db: Session, project_id: int, data: ProjectUpdate, current_user
    ) -> Project:
        project = self.get_project(db, project_id)
        if current_user.role != "admin" and project.created_by != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(project, field, value)
        db.commit()
        db.refresh(project)
        return project

    def delete_project(self, db: Session, project_id: int, current_user) -> None:
        project = self.get_project(db, project_id)
        if current_user.role != "admin" and project.created_by != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
        db.delete(project)
        db.commit()


project_service = ProjectService()
