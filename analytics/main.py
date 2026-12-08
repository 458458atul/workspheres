from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="WorkSphere Analytics Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Task(BaseModel):
    id: str
    title: str
    status: str
    created_at: str
    updated_at: str

class ProjectAnalyticsRequest(BaseModel):
    project_id: str
    tasks: List[Task]

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "analytics"}

@app.post("/analyze")
def analyze_project(data: ProjectAnalyticsRequest):
    total_tasks = len(data.tasks)
    pending_tasks = sum(1 for t in data.tasks if t.status in ["todo", "in_progress"])
    completed_tasks = sum(1 for t in data.tasks if t.status == "done")
    
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
    
    return {
        "project_id": data.project_id,
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "completion_rate": round(completion_rate, 2),
        "status": "healthy" if completion_rate > 50 else "needs_attention"
    }