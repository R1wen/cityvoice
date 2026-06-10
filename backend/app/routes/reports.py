from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from app.database import get_db
from app.models.report import Report, ReportStatus


class ReportCreate(BaseModel):
    title: str
    description: str
    category: str
    severity: str = "medium"
    latitude: float
    longitude: float
    neighborhood: str | None = None
    address: str | None = None
    reporter_email: str | None = None


class ReportResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str
    status: str
    severity: str
    latitude: float
    longitude: float
    neighborhood: str | None
    address: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


router = APIRouter()


@router.get("/", response_model=list[ReportResponse], summary="List all reports")
async def list_reports(
    status: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Report).order_by(Report.created_at.desc())
    if status:
        stmt = stmt.where(Report.status == status)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post(
    "/",
    response_model=ReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new report",
)
async def create_report(payload: ReportCreate, db: AsyncSession = Depends(get_db)):
    report = Report(**payload.model_dump())
    db.add(report)
    await db.commit()
    await db.refresh(report)
    return report


@router.get("/{report_id}", response_model=ReportResponse, summary="Get a single report")
async def get_report(report_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.patch(
    "/{report_id}/status",
    response_model=ReportResponse,
    summary="Update report status",
)
async def update_status(
    report_id: int,
    new_status: ReportStatus,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.status = new_status
    await db.commit()
    await db.refresh(report)
    return report
