from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str  # admin, supervisor, subcontractor, customer, staff
    phone: Optional[str] = None
    company: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str
    phone: Optional[str] = None
    company: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class OnsiteTask(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task_number: int
    name: str
    department: str
    status: str = "pending"  # pending, in_progress, completed
    date_started: Optional[str] = None
    date_completed: Optional[str] = None
    date_ordered: Optional[str] = None
    assignee: Optional[str] = None
    notes: str = ""

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    client_id: str
    client_name: str
    address: str
    status: str  # planning, presite, in_progress, on_hold, completed
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    budget: float
    supervisor_id: Optional[str] = None
    supervisor_name: Optional[str] = None
    description: Optional[str] = None
    completion_percentage: int = 0
    notes: Optional[str] = None
    onsite_tasks: List[OnsiteTask] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProjectCreate(BaseModel):
    name: str
    client_id: str
    client_name: str
    address: str
    status: str = "planning"
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    budget: float
    supervisor_id: Optional[str] = None
    supervisor_name: Optional[str] = None
    description: Optional[str] = None

class Milestone(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    name: str
    due_date: str
    status: str  # pending, ordered, in_progress, completed, delayed
    completion_percentage: int = 0
    notes: Optional[str] = None
    ordered_booked_for: Optional[str] = None  # Date or person name
    completed_date: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MilestoneCreate(BaseModel):
    project_id: str
    name: str
    due_date: str
    status: str = "pending"
    notes: Optional[str] = None
    ordered_booked_for: Optional[str] = None

class Document(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    name: str
    type: str  # plan, permit, contract, photo, report
    content: str  # base64 encoded or text
    uploaded_by: str
    uploaded_by_name: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DocumentCreate(BaseModel):
    project_id: str
    name: str
    type: str
    content: str
    uploaded_by_name: str

class Inspection(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    inspector_id: str
    inspector_name: str
    date: str
    status: str  # passed, failed, pending_review
    notes: str
    photos: List[str] = []  # base64 encoded images
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InspectionCreate(BaseModel):
    project_id: str
    inspector_name: str
    date: str
    status: str
    notes: str
    photos: List[str] = []

class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: str
    status: str  # new, contacted, qualified, proposal_sent, won, lost
    source: str
    assigned_to: Optional[str] = None
    notes: Optional[str] = None
    budget: Optional[float] = None
    address: Optional[str] = None
    job_type: Optional[str] = None  # single_storey, double_storey, multi_unit_single, multi_unit_double
    sales_rep: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LeadCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    status: str = "new"
    source: str
    assigned_to: Optional[str] = None
    notes: Optional[str] = None
    budget: Optional[float] = None
    address: Optional[str] = None
    job_type: Optional[str] = None
    sales_rep: Optional[str] = None

class JobType(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    display_name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class JobTypeCreate(BaseModel):
    name: str
    display_name: str

class Selection(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    client_id: str
    category: str  # flooring, fixtures, colors, appliances
    item: str
    status: str  # pending, approved, rejected
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SelectionCreate(BaseModel):
    project_id: str
    category: str
    item: str
    status: str = "pending"
    notes: Optional[str] = None

class Variation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    description: str
    cost: float
    status: str  # pending, approved, rejected
    approved_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VariationCreate(BaseModel):
    project_id: str
    description: str
    cost: float
    status: str = "pending"

# Task Management Models
class TaskChecklistItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task_id: str
    description: str
    completed: bool = False
    completed_by: Optional[str] = None
    completed_at: Optional[datetime] = None

class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    lead_id: Optional[str] = None
    sequence: int
    name: str
    category: str
    department: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: str = "pending"  # pending, in_progress, completed
    due_date: Optional[str] = None
    checklist_items: List[str] = []  # List of checklist item descriptions
    checklist_completed: List[bool] = []  # Parallel array of completion status
    completed_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TaskCreate(BaseModel):
    project_id: str
    lead_id: Optional[str] = None
    sequence: int
    name: str
    category: str
    department: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    checklist_items: List[str] = []
    due_date: Optional[str] = None

class TaskUpdate(BaseModel):
    status: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    checklist_completed: Optional[List[bool]] = None

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    type: str  # task_assigned, task_completed, task_overdue
    title: str
    message: str
    link: Optional[str] = None
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# PreSite Job Management Models
class ChecklistItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    text: str
    completed: bool = False

class JobNote(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    text: str
    author_name: str
    author_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PreSiteTask(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str  # Pre Site
    department: str
    assignee_name: str
    sequence: int
    status: str = "pending"  # pending, in_progress, completed
    date_started: Optional[str] = None
    date_completed: Optional[str] = None
    checklist: List[ChecklistItem] = []
    
class PreSiteJob(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    job_no: str
    job_type: str = "single_storey"  # single_storey, double_storey, other
    client_name: str
    client_email: Optional[str] = None
    client_phone: Optional[str] = None
    site_address: str
    rep: str
    ppa_signed_date: Optional[str] = None
    contract_value: Optional[float] = None
    siteworks: Optional[float] = None
    optional_extras: Optional[float] = None
    client_liaison: Optional[str] = None
    status: str = "new_deal_setup"  # new_deal_setup, presite, onsite, completed
    project_id: Optional[str] = None  # Link to corresponding project
    tasks: List[PreSiteTask] = []
    notes: List[JobNote] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PreSiteJobCreate(BaseModel):
    job_no: str
    job_type: str = "single_storey"  # single_storey, double_storey, other
    client_name: str
    client_email: Optional[str] = None
    client_phone: Optional[str] = None
    site_address: str
    rep: str
    ppa_signed_date: Optional[str] = None
    contract_value: Optional[float] = None
    siteworks: Optional[float] = None
    optional_extras: Optional[float] = None
    client_liaison: Optional[str] = None

class PreSiteJobUpdate(BaseModel):
    job_no: Optional[str] = None
    job_type: Optional[str] = None
    client_name: Optional[str] = None
    client_email: Optional[str] = None
    client_phone: Optional[str] = None
    site_address: Optional[str] = None
    rep: Optional[str] = None
    ppa_signed_date: Optional[str] = None
    contract_value: Optional[float] = None
    siteworks: Optional[float] = None
    optional_extras: Optional[float] = None
    client_liaison: Optional[str] = None
    status: Optional[str] = None

class AddNoteRequest(BaseModel):
    text: str

class PreSiteTaskUpdate(BaseModel):
    status: Optional[str] = None
    completed_date: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    department: Optional[str] = None

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Auth routes
@api_router.post("/auth/register", response_model=Token)
async def register(user_input: UserCreate):
    existing = await db.users.find_one({"email": user_input.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user_input.model_dump(exclude={"password"})
    user_obj = User(**user_dict)
    doc = user_obj.model_dump()
    doc['password_hash'] = hash_password(user_input.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    token = create_access_token({"sub": user_obj.id, "email": user_obj.email, "role": user_obj.role})
    return Token(access_token=token, token_type="bearer", user=user_obj)

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if isinstance(user['created_at'], str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    user_obj = User(**{k: v for k, v in user.items() if k != 'password_hash'})
    token = create_access_token({"sub": user_obj.id, "email": user_obj.email, "role": user_obj.role})
    return Token(access_token=token, token_type="bearer", user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    if isinstance(current_user['created_at'], str):
        current_user['created_at'] = datetime.fromisoformat(current_user['created_at'])
    return User(**{k: v for k, v in current_user.items() if k != 'password_hash'})

# Project routes
@api_router.post("/projects", response_model=Project)
async def create_project(project_input: ProjectCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    project_obj = Project(**project_input.model_dump())
    doc = project_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.projects.insert_one(doc)
    return project_obj

@api_router.get("/projects", response_model=List[Project])
async def get_projects(current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user['role'] == 'customer':
        query = {"client_id": current_user['id']}
    elif current_user['role'] == 'supervisor':
        query = {"supervisor_id": current_user['id']}
    
    projects = await db.projects.find(query, {"_id": 0}).to_list(1000)
    for p in projects:
        if isinstance(p.get('created_at'), str):
            p['created_at'] = datetime.fromisoformat(p['created_at'])
    return projects

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if current_user['role'] == 'customer' and project['client_id'] != current_user['id']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if isinstance(project.get('created_at'), str):
        project['created_at'] = datetime.fromisoformat(project['created_at'])
    return Project(**project)

@api_router.put("/projects/{project_id}", response_model=Project)
async def update_project(project_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.projects.update_one({"id": project_id}, {"$set": updates})
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if isinstance(project.get('created_at'), str):
        project['created_at'] = datetime.fromisoformat(project['created_at'])
    return Project(**project)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a project and all associated data (admin only)"""
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admin can delete projects")
    
    # Delete project
    result = await db.projects.delete_one({"id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get all tasks for this project to find associated lead_ids
    tasks = await db.tasks.find({"project_id": project_id}, {"lead_id": 1, "_id": 0}).to_list(1000)
    lead_ids = [task.get('lead_id') for task in tasks if task.get('lead_id')]
    
    # Delete associated milestones
    await db.milestones.delete_many({"project_id": project_id})
    
    # Delete associated documents
    await db.documents.delete_many({"project_id": project_id})
    
    # Delete associated inspections
    await db.inspections.delete_many({"project_id": project_id})
    
    # Delete associated selections
    await db.selections.delete_many({"project_id": project_id})
    
    # Delete associated variations
    await db.variations.delete_many({"project_id": project_id})
    
    # Delete associated tasks
    await db.tasks.delete_many({"project_id": project_id})
    
    # Delete lead-related data for all leads associated with this project
    if lead_ids:
        await db.lead_documents.delete_many({"lead_id": {"$in": lead_ids}})
        await db.lead_photos.delete_many({"lead_id": {"$in": lead_ids}})
        await db.lead_notes.delete_many({"lead_id": {"$in": lead_ids}})
    
    # Delete notifications related to this project
    await db.notifications.delete_many({"link": {"$regex": f"projects/{project_id}"}})
    
    return {"success": True, "message": "Project and all associated data deleted successfully"}

# Onsite Task routes
@api_router.put("/projects/{project_id}/onsite-tasks/{task_id}")
async def update_onsite_task(
    project_id: str,
    task_id: str,
    task_update: dict,
    current_user: dict = Depends(get_current_user)
):
    """Update a specific onsite task"""
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    onsite_tasks = project.get('onsite_tasks', [])
    task_index = None
    
    for idx, task in enumerate(onsite_tasks):
        if task['id'] == task_id:
            task_index = idx
            break
    
    if task_index is None:
        raise HTTPException(status_code=404, detail="Task not found")
    
    current_task = onsite_tasks[task_index]
    
    # Update status
    if 'status' in task_update:
        new_status = task_update['status']
        old_status = current_task.get('status')
        
        # Start task - set date_started
        if new_status == 'in_progress' and old_status == 'pending':
            onsite_tasks[task_index]['status'] = 'in_progress'
            onsite_tasks[task_index]['date_started'] = datetime.now(timezone.utc).isoformat()
        
        # Complete task - set date_completed
        elif new_status == 'completed':
            onsite_tasks[task_index]['status'] = 'completed'
            onsite_tasks[task_index]['date_completed'] = datetime.now(timezone.utc).isoformat()
            
            # Auto-start next task
            if task_index + 1 < len(onsite_tasks):
                if onsite_tasks[task_index + 1]['status'] == 'pending':
                    onsite_tasks[task_index + 1]['status'] = 'in_progress'
                    onsite_tasks[task_index + 1]['date_started'] = datetime.now(timezone.utc).isoformat()
    
    # Update date_ordered if provided
    if 'date_ordered' in task_update:
        onsite_tasks[task_index]['date_ordered'] = task_update['date_ordered']
    
    # Update assignee if provided
    if 'assignee' in task_update:
        onsite_tasks[task_index]['assignee'] = task_update['assignee']
    
    # Update notes if provided
    if 'notes' in task_update:
        onsite_tasks[task_index]['notes'] = task_update['notes']
    
    # Calculate completion percentage
    completed_tasks = sum(1 for t in onsite_tasks if t.get('status') == 'completed')
    total_tasks = len(onsite_tasks)
    completion_percentage = int((completed_tasks / total_tasks) * 100) if total_tasks > 0 else 0
    
    # Update the database
    await db.projects.update_one(
        {"id": project_id},
        {"$set": {
            "onsite_tasks": onsite_tasks,
            "completion_percentage": completion_percentage,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "success": True,
        "message": "Task updated successfully",
        "task": onsite_tasks[task_index],
        "completion_percentage": completion_percentage
    }

# Milestone routes
@api_router.post("/milestones", response_model=Milestone)
async def create_milestone(milestone_input: MilestoneCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    milestone_obj = Milestone(**milestone_input.model_dump())
    doc = milestone_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.milestones.insert_one(doc)
    return milestone_obj

@api_router.get("/milestones/{project_id}", response_model=List[Milestone])
async def get_milestones(project_id: str, current_user: dict = Depends(get_current_user)):
    milestones = await db.milestones.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    for m in milestones:
        if isinstance(m.get('created_at'), str):
            m['created_at'] = datetime.fromisoformat(m['created_at'])
    return milestones

@api_router.put("/milestones/{milestone_id}")
async def update_milestone(milestone_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Not authorized")
    await db.milestones.update_one({"id": milestone_id}, {"$set": updates})
    return {"success": True}

@api_router.post("/milestones/{milestone_id}/complete")
async def complete_milestone(milestone_id: str, current_user: dict = Depends(get_current_user)):
    """Mark milestone as complete and update project progress"""
    if current_user['role'] not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    milestone = await db.milestones.find_one({"id": milestone_id}, {"_id": 0})
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    # Mark as completed
    await db.milestones.update_one(
        {"id": milestone_id},
        {"$set": {
            "status": "completed",
            "completion_percentage": 100,
            "completed_date": datetime.now(timezone.utc).strftime('%Y-%m-%d')
        }}
    )
    
    # Update project overall progress
    all_milestones = await db.milestones.find({"project_id": milestone['project_id']}, {"_id": 0}).to_list(1000)
    if all_milestones:
        completed_count = sum(1 for m in all_milestones if m.get('status') == 'completed')
        overall_progress = int((completed_count / len(all_milestones)) * 100)
        await db.projects.update_one(
            {"id": milestone['project_id']},
            {"$set": {"completion_percentage": overall_progress}}
        )
    
    return {"success": True, "message": "Task completed and progress updated"}

# Document routes
@api_router.post("/documents", response_model=Document)
async def upload_document(doc_input: DocumentCreate, current_user: dict = Depends(get_current_user)):
    doc_obj = Document(**doc_input.model_dump(), uploaded_by=current_user['id'])
    doc = doc_obj.model_dump()
    doc['uploaded_at'] = doc['uploaded_at'].isoformat()
    await db.documents.insert_one(doc)
    return doc_obj

@api_router.get("/documents/{project_id}", response_model=List[Document])
async def get_documents(project_id: str, current_user: dict = Depends(get_current_user)):
    docs = await db.documents.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    for d in docs:
        if isinstance(d.get('uploaded_at'), str):
            d['uploaded_at'] = datetime.fromisoformat(d['uploaded_at'])
    return docs

# Inspection routes
@api_router.post("/inspections", response_model=Inspection)
async def create_inspection(inspection_input: InspectionCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    inspection_obj = Inspection(**inspection_input.model_dump(), inspector_id=current_user['id'])
    doc = inspection_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.inspections.insert_one(doc)
    return inspection_obj

@api_router.get("/inspections/{project_id}", response_model=List[Inspection])
async def get_inspections(project_id: str, current_user: dict = Depends(get_current_user)):
    inspections = await db.inspections.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    for i in inspections:
        if isinstance(i.get('created_at'), str):
            i['created_at'] = datetime.fromisoformat(i['created_at'])
    return inspections

# Lead routes
@api_router.post("/leads", response_model=Lead)
async def create_lead(lead_input: LeadCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    lead_obj = Lead(**lead_input.model_dump())
    doc = lead_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.leads.insert_one(doc)
    return lead_obj

@api_router.get("/leads", response_model=List[Lead])
async def get_leads(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin']:
        raise HTTPException(status_code=403, detail="Not authorized")
    leads = await db.leads.find({}, {"_id": 0}).to_list(1000)
    for l in leads:
        if isinstance(l.get('created_at'), str):
            l['created_at'] = datetime.fromisoformat(l['created_at'])
    return leads

@api_router.put("/leads/{lead_id}")
async def update_lead(lead_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin']:
        raise HTTPException(status_code=403, detail="Not authorized")
    await db.leads.update_one({"id": lead_id}, {"$set": updates})
    return {"success": True}

# Lead Documents, Photos, Notes
class LeadDocument(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lead_id: str
    name: str
    type: str
    content: str
    uploaded_by_name: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LeadPhoto(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lead_id: str
    caption: str
    content: str
    uploaded_by_name: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LeadNote(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lead_id: str
    content: str
    created_by_name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

@api_router.post("/leads/documents")
async def upload_lead_document(doc: dict, current_user: dict = Depends(get_current_user)):
    doc_obj = LeadDocument(**doc)
    doc_dict = doc_obj.model_dump()
    doc_dict['uploaded_at'] = doc_dict['uploaded_at'].isoformat()
    await db.lead_documents.insert_one(doc_dict)
    return doc_obj

@api_router.get("/leads/{lead_id}/documents")
async def get_lead_documents(lead_id: str, current_user: dict = Depends(get_current_user)):
    docs = await db.lead_documents.find({"lead_id": lead_id}, {"_id": 0}).to_list(1000)
    for d in docs:
        if isinstance(d.get('uploaded_at'), str):
            d['uploaded_at'] = datetime.fromisoformat(d['uploaded_at'])
    return docs

@api_router.post("/leads/photos")
async def upload_lead_photo(photo: dict, current_user: dict = Depends(get_current_user)):
    photo_obj = LeadPhoto(**photo)
    photo_dict = photo_obj.model_dump()
    photo_dict['uploaded_at'] = photo_dict['uploaded_at'].isoformat()
    await db.lead_photos.insert_one(photo_dict)
    return photo_obj

@api_router.get("/leads/{lead_id}/photos")
async def get_lead_photos(lead_id: str, current_user: dict = Depends(get_current_user)):
    photos = await db.lead_photos.find({"lead_id": lead_id}, {"_id": 0}).to_list(1000)
    for p in photos:
        if isinstance(p.get('uploaded_at'), str):
            p['uploaded_at'] = datetime.fromisoformat(p['uploaded_at'])
    return photos

@api_router.post("/leads/notes")
async def add_lead_note(note: dict, current_user: dict = Depends(get_current_user)):
    note_obj = LeadNote(**note)
    note_dict = note_obj.model_dump()
    note_dict['created_at'] = note_dict['created_at'].isoformat()
    await db.lead_notes.insert_one(note_dict)
    return note_obj

@api_router.get("/leads/{lead_id}/notes")
async def get_lead_notes(lead_id: str, current_user: dict = Depends(get_current_user)):
    notes = await db.lead_notes.find({"lead_id": lead_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for n in notes:
        if isinstance(n.get('created_at'), str):
            n['created_at'] = datetime.fromisoformat(n['created_at'])
    return notes

# Job Types endpoints
@api_router.get("/job-types", response_model=List[JobType])
async def get_job_types():
    """Get all job types"""
    job_types = await db.job_types.find({}, {"_id": 0}).sort("display_name", 1).to_list(1000)
    return job_types

@api_router.post("/job-types", response_model=JobType)
async def create_job_type(job_type: JobTypeCreate, current_user: dict = Depends(get_current_user)):
    """Create a new job type (admin only)"""
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admin can create job types")
    
    # Check if job type with same name already exists
    existing = await db.job_types.find_one({"name": job_type.name})
    if existing:
        raise HTTPException(status_code=400, detail="Job type with this name already exists")
    
    job_type_obj = JobType(**job_type.model_dump())
    await db.job_types.insert_one(job_type_obj.model_dump())
    return job_type_obj

@api_router.delete("/job-types/{job_type_id}")
async def delete_job_type(job_type_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a job type (admin only)"""
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admin can delete job types")
    
    result = await db.job_types.delete_one({"id": job_type_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Job type not found")
    
    return {"success": True, "message": "Job type deleted successfully"}


@api_router.get("/tasks/lead/{lead_id}")
async def get_lead_tasks(lead_id: str, current_user: dict = Depends(get_current_user)):
    """Get all tasks for a lead"""
    query = {"lead_id": lead_id}
    
    # Staff users can only see their own tasks
    if current_user['role'] == 'staff':
        query["assignee_id"] = current_user['id']
    
    tasks = await db.tasks.find(query, {"_id": 0}).to_list(1000)
    for t in tasks:
        if isinstance(t.get('created_at'), str):
            t['created_at'] = datetime.fromisoformat(t['created_at'])
        if isinstance(t.get('completed_at'), str):
            t['completed_at'] = datetime.fromisoformat(t['completed_at'])
    return sorted(tasks, key=lambda x: x.get('sequence', 999))

# Selection routes
@api_router.post("/selections", response_model=Selection)
async def create_selection(selection_input: SelectionCreate, current_user: dict = Depends(get_current_user)):
    selection_obj = Selection(**selection_input.model_dump(), client_id=current_user['id'])
    doc = selection_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.selections.insert_one(doc)
    return selection_obj

@api_router.get("/selections/{project_id}", response_model=List[Selection])
async def get_selections(project_id: str, current_user: dict = Depends(get_current_user)):
    selections = await db.selections.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    for s in selections:
        if isinstance(s.get('created_at'), str):
            s['created_at'] = datetime.fromisoformat(s['created_at'])
    return selections

@api_router.put("/selections/{selection_id}")
async def update_selection(selection_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    await db.selections.update_one({"id": selection_id}, {"$set": updates})
    return {"success": True}

# Variation routes
@api_router.post("/variations", response_model=Variation)
async def create_variation(variation_input: VariationCreate, current_user: dict = Depends(get_current_user)):
    variation_obj = Variation(**variation_input.model_dump())
    doc = variation_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.variations.insert_one(doc)
    return variation_obj

@api_router.get("/variations/{project_id}", response_model=List[Variation])
async def get_variations(project_id: str, current_user: dict = Depends(get_current_user)):
    variations = await db.variations.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    for v in variations:
        if isinstance(v.get('created_at'), str):
            v['created_at'] = datetime.fromisoformat(v['created_at'])
    return variations

@api_router.put("/variations/{variation_id}")
async def update_variation(variation_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin']:
        raise HTTPException(status_code=403, detail="Not authorized")
    await db.variations.update_one({"id": variation_id}, {"$set": updates})
    return {"success": True}

# Dashboard stats
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    stats = {}
    
    if current_user['role'] == 'admin':
        stats['total_projects'] = await db.projects.count_documents({})
        stats['active_projects'] = await db.projects.count_documents({"status": "in_progress"})
        stats['total_leads'] = await db.leads.count_documents({})
        stats['new_leads'] = await db.leads.count_documents({"status": "new"})
    elif current_user['role'] == 'customer':
        user_projects = await db.projects.find({"client_id": current_user['id']}, {"_id": 0}).to_list(1000)
        stats['my_projects'] = len(user_projects)
        if user_projects:
            project_id = user_projects[0]['id']
            stats['pending_selections'] = await db.selections.count_documents({"project_id": project_id, "status": "pending"})
            stats['documents'] = await db.documents.count_documents({"project_id": project_id})
    elif current_user['role'] == 'supervisor':
        stats['assigned_projects'] = await db.projects.count_documents({"supervisor_id": current_user['id']})
        stats['pending_inspections'] = await db.inspections.count_documents({"inspector_id": current_user['id'], "status": "pending_review"})
    elif current_user['role'] == 'staff':
        stats['my_tasks'] = await db.tasks.count_documents({"assignee_id": current_user['id']})
        stats['pending_tasks'] = await db.tasks.count_documents({"assignee_id": current_user['id'], "status": "pending"})
        stats['completed_tasks'] = await db.tasks.count_documents({"assignee_id": current_user['id'], "status": "completed"})
    
    return stats

@api_router.get("/users", response_model=List[User])
async def get_users(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin']:
        raise HTTPException(status_code=403, detail="Not authorized")
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    for u in users:
        if isinstance(u.get('created_at'), str):
            u['created_at'] = datetime.fromisoformat(u['created_at'])
    return users

# Timeline Template Routes
@api_router.get("/timeline-templates")
async def get_timeline_templates(current_user: dict = Depends(get_current_user)):
    """Get all timeline templates"""
    templates = await db.timeline_templates.find({}, {"_id": 0}).to_list(1000)
    return templates

@api_router.post("/projects/{project_id}/apply-timeline")
async def apply_timeline_to_project(project_id: str, template_name: str, current_user: dict = Depends(get_current_user)):
    """Apply a timeline template to a project (creates all milestones)"""
    if current_user['role'] not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get template
    template = await db.timeline_templates.find_one({"name": template_name}, {"_id": 0})
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    # Create all milestones from template
    created_count = 0
    for task in template['tasks']:
        milestone = Milestone(
            project_id=project_id,
            name=task['name'],
            due_date="",  # To be set by user
            status="pending",
            completion_percentage=0,
            notes=f"Category: {task['category']}"
        )
        doc = milestone.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.milestones.insert_one(doc)
        created_count += 1
    
    return {"success": True, "message": f"Created {created_count} onsite tasks from {template_name} template"}

# Task Management Routes
TASK_TEMPLATES = [
    {"sequence": 1, "name": "New Lead - Information Entry", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": ["Input Client information", "Specify dwelling type", "Initial contact made with Client"], "days_to_complete": 1},
    {"sequence": 2, "name": "New Lead - Followup Call", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": [], "days_to_complete": 2},
    {"sequence": 3, "name": "New Lead - Initial Client Meeting", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": ["Establish job budget/viability"], "days_to_complete": 3},
    {"sequence": 4, "name": "Initial Contact Made - Approve for Design", "category": "Sales", "department": "Administration", "assignee_name": "Ben White", "checklist": [], "days_to_complete": 1},
    {"sequence": 5, "name": "Initial Contact Made - Submit for Design", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": ["Checked if survey available", "Provide design/developers guidelines", "Provide budget and brief"], "days_to_complete": 1},
    {"sequence": 6, "name": "Plan Design - Generate Design", "category": "Sales", "department": "Drafting", "assignee_name": "Gary Henderson", "checklist": [], "days_to_complete": 5},
    {"sequence": 7, "name": "Plan Design Presented - Send Sketch to Client", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": [], "days_to_complete": 1},
    {"sequence": 8, "name": "Plan Design Presented - Log Sketch Amendments", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": ["Log all changes required to sketch", "Submit to Designer"], "days_to_complete": 2},
    {"sequence": 9, "name": "Plan Design Presented - Update Sketch", "category": "Sales", "department": "Drafting", "assignee_name": "Gary Henderson", "checklist": ["Update sketch revision number", "Submit amended sketch to Sales Consultant"], "days_to_complete": 3},
    {"sequence": 10, "name": "Plan Design Presented - Prepare for Estimating", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": ["Log Inclusions", "Log Options", "Complete Siteworks Checklist", "Upload site photos"], "days_to_complete": 2},
    {"sequence": 11, "name": "In Estimating - Generate Estimate", "category": "Sales", "department": "Estimating", "assignee_name": "Chris Pontin", "checklist": ["Generate House Price", "Generate Options", "Generate Siteworks"], "days_to_complete": 3},
    {"sequence": 12, "name": "In Estimating - Price Check/Confirmation", "category": "Sales", "department": "Estimating", "assignee_name": "Chris Pontin", "checklist": ["House price checked with Ben"], "days_to_complete": 1},
    {"sequence": 13, "name": "In Estimating - Generate Proposal", "category": "Sales", "department": "Estimating", "assignee_name": "Chris Pontin", "checklist": [], "days_to_complete": 1},
    {"sequence": 14, "name": "Estimate Presented - Send Proposal to Client", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": [], "days_to_complete": 1},
    {"sequence": 15, "name": "Estimate Presented - Followup Call/Meeting", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": ["Approved", "Amendments required"], "days_to_complete": 3},
    {"sequence": 16, "name": "Estimate Presented - PPA Signing Meeting/Call", "category": "Sales", "department": "Sales", "assignee_name": None, "checklist": ["Plan changes and selection options logged", "Check client details", "Certificate of Title requested", "PPA documents signed by Client", "PPA documents signed by Sales Consultant"], "days_to_complete": 5},
    {"sequence": 17, "name": "PPA Signed - PPA Deposit Received", "category": "Pre Contract", "department": "Accounts", "assignee_name": "Maureen van Aarde", "checklist": ["Deposit received", "Invoiced & receipted"], "days_to_complete": 7},
    {"sequence": 18, "name": "PPA Signed - Job specification & plan check", "category": "Pre Contract", "department": "Contracts", "assignee_name": "Mark van Aarde", "checklist": ["Job lever-arch file opened", "Check plan and specification against original", "All relevant documents saved to system", "Record any deductions", "Check BAL", "Check Noise"], "days_to_complete": 2},
    {"sequence": 19, "name": "PPA Signed - Request DB4UD", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": [], "days_to_complete": 1},
    {"sequence": 20, "name": "PPA Signed - Site Survey", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": ["Check if survey provided and order if required", "Survey ordered", "Survey received"], "days_to_complete": 10},
    {"sequence": 21, "name": "PPA Signed - Site Classification", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": ["Check if site class provided and order if required", "Site class ordered", "Site class received"], "days_to_complete": 14},
    {"sequence": 22, "name": "PPA Signed - DA/Planning Check", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": ["DA/Planning Required"], "days_to_complete": 2},
    {"sequence": 23, "name": "In Planning - Assign Draftee", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": ["Planning"], "days_to_complete": 1},
    {"sequence": 24, "name": "In Planning - Prepare Planning Drawings", "category": "Pre Contract", "department": "Drafting", "assignee_name": None, "checklist": [], "days_to_complete": 7},
    {"sequence": 25, "name": "In Planning - Planning Drawings Checking", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": [], "days_to_complete": 2},
    {"sequence": 26, "name": "Working Drawings - Assign Draftee", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": [], "days_to_complete": 1},
    {"sequence": 27, "name": "Working Drawings - Prepare Drawings", "category": "Pre Contract", "department": "Drafting", "assignee_name": None, "checklist": [], "days_to_complete": 10},
    {"sequence": 28, "name": "Working Drawings - Checking", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": [], "days_to_complete": 2},
    {"sequence": 29, "name": "In Planning - Planning/DA Approval Lodgement", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": ["Lodged", "Paid", "Received"], "days_to_complete": 30},
    {"sequence": 30, "name": "In Planning - Planning/DA Checked", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": [], "days_to_complete": 2},
    {"sequence": 31, "name": "Drafting - Check/Order BAL Certification", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": ["BAL Checked", "BAL Ordered", "BAL Received"], "days_to_complete": 14},
    {"sequence": 32, "name": "Drafting - Check/Order Noise Report", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": ["Noise Checked", "Noise Ordered", "Noise Received"], "days_to_complete": 14},
    {"sequence": 33, "name": "Drafting - Order Energy Report", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": ["Energy Ordered", "Energy Received", "Changes logged (if any)"], "days_to_complete": 14},
    {"sequence": 34, "name": "Working Drawings - Demolition Notice", "category": "Pre Contract", "department": "Sales", "assignee_name": None, "checklist": ["Notify Drafting once Clients Demolition has been completed"], "days_to_complete": 14},
    {"sequence": 35, "name": "Pre Contract - Raise Amendments", "category": "Pre Contract", "department": "Sales", "assignee_name": None, "checklist": ["Log all required amendments", "Provide markups where required"], "days_to_complete": 3},
    {"sequence": 36, "name": "Pre Contract - Submit Amendments for Signing", "category": "Pre Contract", "department": "Sales", "assignee_name": None, "checklist": ["Final structural sign-off", "Signed amendments"], "days_to_complete": 5},
    {"sequence": 37, "name": "Pre Contract - Submit Amendments to Drafting", "category": "Pre Contract", "department": "Sales", "assignee_name": None, "checklist": ["Amendments checked", "Amendments added to working drawings", "Queries logged (if applicable)"], "days_to_complete": 2},
    {"sequence": 38, "name": "Pre Contract - Update Working Drawings", "category": "Pre Contract", "department": "Drafting", "assignee_name": "Carl Anderson", "checklist": [], "days_to_complete": 5},
    {"sequence": 39, "name": "Contracts In Progress - Request Siteworks Quotes", "category": "Pre Contract", "department": "Contracts", "assignee_name": "Mark van Aarde", "checklist": ["Earthworks received", "Stormwater received", "Retaining received", "Noted additional items (if any)"], "days_to_complete": 10},
    {"sequence": 40, "name": "Contracts In Progress - Prepare Addenda", "category": "Pre Contract", "department": "Contracts", "assignee_name": "Mark van Aarde", "checklist": ["Working drawing set checked", "Addenda complete"], "days_to_complete": 3},
    {"sequence": 41, "name": "Contracts In Progress - Energy Upgrades", "category": "Pre Contract", "department": "Contracts", "assignee_name": "Mark van Aarde", "checklist": ["Energy upgrades checked", "Energy upgrades costed (if required)", "Plans checked"], "days_to_complete": 2},
    {"sequence": 42, "name": "Contracts In Progress - BAL Upgrades", "category": "Pre Contract", "department": "Contracts", "assignee_name": "Mark van Aarde", "checklist": ["BAL checked against estimate for changes", "Costings updated (if required)"], "days_to_complete": 2},
    {"sequence": 43, "name": "Contracts In Progress - Noise Upgrades", "category": "Pre Contract", "department": "Contracts", "assignee_name": "Mark van Aarde", "checklist": ["Noise upgrades noted", "Noise upgrades costed", "Job costings updated accordingly"], "days_to_complete": 2},
    {"sequence": 44, "name": "Contracts In Progress - Final Check", "category": "Pre Contract", "department": "Contracts", "assignee_name": "Mark van Aarde", "checklist": ["Price Checked", "All amendments accounted for", "All upgrades accounted for", "Planning amendments accounted for", "WD set checked and updated", "Client details and contact info checked", "Payment schedule calculated", "HIA Document generated"], "days_to_complete": 2},
    {"sequence": 45, "name": "Contracts In Progress - Contracts Issued", "category": "Pre Contract", "department": "Contracts", "assignee_name": "Mark van Aarde", "checklist": ["DocuSign Documents submitted to Client", "DocuSign documents received back signed", "All documents uploaded"], "days_to_complete": 7},
    {"sequence": 46, "name": "Contracts In Progress - Prepare Client for Prestart", "category": "Pre Contract", "department": "Sales", "assignee_name": None, "checklist": ["Introduced Client to Portal", "Advised Client to Complete Tile Selection"], "days_to_complete": 3},
]

async def create_notification(user_id: str, notification_type: str, title: str, message: str, link: str = None):
    """Helper function to create in-app notifications"""
    notification = Notification(
        user_id=user_id,
        type=notification_type,
        title=title,
        message=message,
        link=link
    )
    doc = notification.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.notifications.insert_one(doc)

async def auto_create_next_task(project_id: str, lead_id: str, completed_sequence: int, sales_consultant_id: str = None):
    """Automatically create next task in sequence when current task completes"""
    next_sequence = completed_sequence + 1
    
    # Find template for next task
    template = next((t for t in TASK_TEMPLATES if t['sequence'] == next_sequence), None)
    if not template:
        return None  # No more tasks
    
    # Determine assignee
    assignee_id = None
    assignee_name = template['assignee_name']
    
    if assignee_name:
        # Find user by name
        user = await db.users.find_one({"name": assignee_name}, {"_id": 0})
        if user:
            assignee_id = user['id']
    elif template['department'] == 'Sales' and sales_consultant_id:
        # Assign to sales consultant
        user = await db.users.find_one({"id": sales_consultant_id}, {"_id": 0})
        if user:
            assignee_id = user['id']
            assignee_name = user['name']
    
    # Calculate due date
    due_date = (datetime.now(timezone.utc) + timedelta(days=template['days_to_complete'])).strftime('%Y-%m-%d')
    
    # Create task
    task = Task(
        project_id=project_id,
        lead_id=lead_id,
        sequence=template['sequence'],
        name=template['name'],
        category=template['category'],
        department=template['department'],
        assignee_id=assignee_id,
        assignee_name=assignee_name,
        status='pending',
        due_date=due_date,
        checklist_items=template['checklist'],
        checklist_completed=[False] * len(template['checklist'])
    )
    
    doc = task.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.tasks.insert_one(doc)
    
    # Create notification for assignee
    if assignee_id:
        await create_notification(
            user_id=assignee_id,
            notification_type='task_assigned',
            title='New Task Assigned',
            message=f'You have been assigned: {template["name"]}',
            link=f'/tasks'
        )
    
    return task

@api_router.post("/tasks/start-workflow")
async def start_task_workflow(project_id: str, lead_id: str, sales_consultant_id: str, current_user: dict = Depends(get_current_user)):
    """Start the task workflow for a new lead/project"""
    if current_user['role'] not in ['admin']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Create first task
    template = TASK_TEMPLATES[0]
    
    # First task assigned to sales consultant
    due_date = (datetime.now(timezone.utc) + timedelta(days=template['days_to_complete'])).strftime('%Y-%m-%d')
    
    task = Task(
        project_id=project_id,
        lead_id=lead_id,
        sequence=template['sequence'],
        name=template['name'],
        category=template['category'],
        department=template['department'],
        assignee_id=sales_consultant_id,
        assignee_name=current_user['name'],
        status='pending',
        due_date=due_date,
        checklist_items=template['checklist'],
        checklist_completed=[False] * len(template['checklist'])
    )
    
    doc = task.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.tasks.insert_one(doc)
    
    # Notify sales consultant
    await create_notification(
        user_id=sales_consultant_id,
        notification_type='task_assigned',
        title='New Lead Task Assigned',
        message=f'You have been assigned: {template["name"]}',
        link=f'/tasks'
    )
    
    return {"success": True, "task": task}

@api_router.get("/tasks/my-tasks", response_model=List[Task])
async def get_my_tasks(current_user: dict = Depends(get_current_user)):
    """Get all tasks assigned to current user"""
    tasks = await db.tasks.find({"assignee_id": current_user['id']}, {"_id": 0}).to_list(1000)
    for t in tasks:
        if isinstance(t.get('created_at'), str):
            t['created_at'] = datetime.fromisoformat(t['created_at'])
        if isinstance(t.get('completed_at'), str):
            t['completed_at'] = datetime.fromisoformat(t['completed_at'])
    return sorted(tasks, key=lambda x: (x.get('status') != 'pending', x.get('sequence', 999)))

@api_router.get("/tasks/project/{project_id}", response_model=List[Task])
async def get_project_tasks(project_id: str, current_user: dict = Depends(get_current_user)):
    """Get all tasks for a project (admin view)"""
    if current_user['role'] not in ['admin']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    tasks = await db.tasks.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    for t in tasks:
        if isinstance(t.get('created_at'), str):
            t['created_at'] = datetime.fromisoformat(t['created_at'])
        if isinstance(t.get('completed_at'), str):
            t['completed_at'] = datetime.fromisoformat(t['completed_at'])
    return sorted(tasks, key=lambda x: x.get('sequence', 999))

@api_router.put("/tasks/{task_id}/checklist")
async def update_checklist(task_id: str, checklist_completed: List[bool], current_user: dict = Depends(get_current_user)):
    """Update checklist items for a task"""
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Allow admin to update any task, or assignee to update their own
    if current_user['role'] != 'admin' and task['assignee_id'] != current_user['id']:
        raise HTTPException(status_code=403, detail="Not your task")
    
    await db.tasks.update_one({"id": task_id}, {"$set": {"checklist_completed": checklist_completed}})
    return {"success": True}

@api_router.post("/tasks/{task_id}/complete")
async def complete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    """Mark task as complete and auto-create next task"""
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Allow admin to complete any task, or assignee to complete their own
    if current_user['role'] != 'admin' and task['assignee_id'] != current_user['id']:
        raise HTTPException(status_code=403, detail="Not your task")
    
    # Check all checklist items are completed
    if task.get('checklist_items') and len(task.get('checklist_items', [])) > 0:
        if not all(task.get('checklist_completed', [])):
            raise HTTPException(status_code=400, detail="All checklist items must be completed first")
    
    # Mark task as completed
    await db.tasks.update_one(
        {"id": task_id},
        {"$set": {
            "status": "completed",
            "completed_at": datetime.now(timezone.utc).isoformat(),
            "completed_by": current_user['name']
        }}
    )
    
    # Auto-create next task
    await auto_create_next_task(
        project_id=task['project_id'],
        lead_id=task.get('lead_id'),
        completed_sequence=task['sequence'],
        sales_consultant_id=task['assignee_id'] if task['department'] == 'Sales' else None
    )
    
    return {"success": True, "message": "Task completed and next task created"}

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: dict = Depends(get_current_user)):
    """Get user notifications"""
    notifications = await db.notifications.find({"user_id": current_user['id']}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for n in notifications:
        if isinstance(n.get('created_at'), str):
            n['created_at'] = datetime.fromisoformat(n['created_at'])
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    """Mark notification as read"""
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user['id']},
        {"$set": {"read": True}}
    )
    return {"success": True}

@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    """Get count of unread notifications"""
    count = await db.notifications.count_documents({"user_id": current_user['id'], "read": False})
    return {"count": count}

# PreSite Job Management Routes
def create_presite_tasks():
    """Generate the complete list of 44 presite workflow tasks based on Job Tasks v1.csv"""
    tasks = []
    
    # Task 1: New Deal Set Up
    tasks.append(PreSiteTask(
        name="New Deal Set Up",
        category="Pre Site",
        department="Administration",
        assignee_name="Mark van Aarde",
        sequence=1,
        checklist=[
            ChecklistItem(text="All relevant documents saved to system"),
            ChecklistItem(text="Job lever-arch file opened"),
            ChecklistItem(text="Check plan and specification against original, record any deductions")
        ]
    ))
    
    # Task 2: Contour survey ordered
    tasks.append(PreSiteTask(
        name="Contour survey ordered",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=2,
        checklist=[ChecklistItem(text="Check survey not already supplied")]
    ))
    
    # Task 3: Dial before you dig
    tasks.append(PreSiteTask(
        name="Dial before you dig",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=3,
        checklist=[]
    ))
    
    # Task 4: Submit for BAL report/certificate
    tasks.append(PreSiteTask(
        name="Submit for BAL report/certificate",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=4,
        checklist=[]
    ))
    
    # Task 5: Submit for Noise assessment
    tasks.append(PreSiteTask(
        name="Submit for Noise assessment",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=5,
        checklist=[]
    ))
    
    # Task 6: Submit for Site Classification
    tasks.append(PreSiteTask(
        name="Submit for Site Classification",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=6,
        checklist=[]
    ))
    
    # Task 7: Planning check
    tasks.append(PreSiteTask(
        name="Planning check",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=7,
        checklist=[
            ChecklistItem(text="Check if planning approval required"),
            ChecklistItem(text="Check if developer approval required")
        ]
    ))
    
    # Task 8: Generate planning drawings
    tasks.append(PreSiteTask(
        name="Generate planning drawings",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=8,
        checklist=[]
    ))
    
    # Task 9: Submit for planning/developers approval
    tasks.append(PreSiteTask(
        name="Submit for planning/developers approval",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=9,
        checklist=[
            ChecklistItem(text="Submission date logged"),
            ChecklistItem(text="Fees paid"),
            ChecklistItem(text="Receipt date logged"),
            ChecklistItem(text="DA number logged")
        ]
    ))
    
    # Task 10: Planning approval received
    tasks.append(PreSiteTask(
        name="Planning approval received",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=10,
        checklist=[
            ChecklistItem(text="Planning approval checked"),
            ChecklistItem(text="Stamped plans saved to system"),
            ChecklistItem(text="Planning amendments logged"),
            ChecklistItem(text="Variations raised for changes")
        ]
    ))
    
    # Tasks 11-15: Quotes (Estimating - Mark van Aarde)
    quote_tasks = [
        "Earthworks quotes",
        "Stormwater quotes",
        "Retaining quotes",
        "A/C quotes",
        "Turnkey quotes"
    ]
    for idx, task_name in enumerate(quote_tasks, start=11):
        checklist = [ChecklistItem(text=f"{task_name.split()[0]} quote requested")] if idx <= 14 else []
        tasks.append(PreSiteTask(
            name=task_name,
            category="Pre Site",
            department="Estimating",
            assignee_name="Mark van Aarde",
            sequence=idx,
            checklist=checklist
        ))
    
    # Task 16-17: Working drawings
    tasks.append(PreSiteTask(
        name="Generate working drawings",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=16,
        checklist=[]
    ))
    
    tasks.append(PreSiteTask(
        name="Check working drawings",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=17,
        checklist=[]
    ))
    
    # Task 18: Submit for energy report
    tasks.append(PreSiteTask(
        name="Submit for energy report",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=18,
        checklist=[]
    ))
    
    # Tasks 19-21: Report checking (Estimating)
    tasks.append(PreSiteTask(
        name="Energy report checked & priced",
        category="Pre Site",
        department="Estimating",
        assignee_name="Mark van Aarde",
        sequence=19,
        checklist=[
            ChecklistItem(text="Obtain quotes if required"),
            ChecklistItem(text="Raise variation as required")
        ]
    ))
    
    tasks.append(PreSiteTask(
        name="BAL report checked & priced",
        category="Pre Site",
        department="Estimating",
        assignee_name="Mark van Aarde",
        sequence=20,
        checklist=[ChecklistItem(text="Raise variation as required")]
    ))
    
    tasks.append(PreSiteTask(
        name="Noise report checked & priced",
        category="Pre Site",
        department="Estimating",
        assignee_name="Mark van Aarde",
        sequence=21,
        checklist=[ChecklistItem(text="Raise variation as required")]
    ))
    
    # Task 22: Generate contract
    tasks.append(PreSiteTask(
        name="Generate contract",
        category="Pre Site",
        department="Administration",
        assignee_name="Mark van Aarde",
        sequence=22,
        checklist=[
            ChecklistItem(text="Client details checked"),
            ChecklistItem(text="Planning approval changes checked"),
            ChecklistItem(text="Provisional sums checked")
        ]
    ))
    
    # Task 23: Contract signing
    tasks.append(PreSiteTask(
        name="Contract signing",
        category="Pre Site",
        department="Administration",
        assignee_name="Mark van Aarde",
        sequence=23,
        checklist=[
            ChecklistItem(text="Contract checked"),
            ChecklistItem(text="Contract submitted to Client"),
            ChecklistItem(text="Contract signed by Client"),
            ChecklistItem(text="Contract signed by Danmar")
        ]
    ))
    
    # Task 24: Prepare Client for prestart
    tasks.append(PreSiteTask(
        name="Prepare Client for prestart",
        category="Pre Site",
        department="Sales",
        assignee_name="Sales Team",
        sequence=24,
        checklist=[
            ChecklistItem(text="Prestart pack provided to client"),
            ChecklistItem(text="Client portal selections complete")
        ]
    ))
    
    # Tasks 25-27: Engineering
    tasks.append(PreSiteTask(
        name="Submit for engineering",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=25,
        checklist=[]
    ))
    
    tasks.append(PreSiteTask(
        name="Check engineering",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=26,
        checklist=[]
    ))
    
    tasks.append(PreSiteTask(
        name="Engineering variation notification",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=27,
        checklist=[
            ChecklistItem(text="Required changes logged and submitted to Estimating/prestart consultant for variation to be raised")
        ]
    ))
    
    # Tasks 28-30: Compliance docs
    tasks.append(PreSiteTask(
        name="WAWA",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=28,
        checklist=[ChecklistItem(text="Submitted")]
    ))
    
    tasks.append(PreSiteTask(
        name="CDC",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=29,
        checklist=[
            ChecklistItem(text="Submitted"),
            ChecklistItem(text="Received")
        ]
    ))
    
    tasks.append(PreSiteTask(
        name="BA20",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=30,
        checklist=[ChecklistItem(text="Submitted")]
    ))
    
    # Task 31: Finance approval
    tasks.append(PreSiteTask(
        name="Finance approval",
        category="Pre Site",
        department="Accounts",
        assignee_name="Maureen van Aarde",
        sequence=31,
        checklist=[ChecklistItem(text="Requested")]
    ))
    
    # Task 32: Engineering variations
    tasks.append(PreSiteTask(
        name="Engineering variations",
        category="Pre Site",
        department="Estimating",
        assignee_name="Mark van Aarde, Paul Colangelo",
        sequence=32,
        checklist=[
            ChecklistItem(text="Engineering variations raised"),
            ChecklistItem(text="Engineering variations submitted to Client"),
            ChecklistItem(text="Engineering variations signed")
        ]
    ))
    
    # Task 33: Prestart meeting
    tasks.append(PreSiteTask(
        name="Prestart meeting",
        category="Pre Site",
        department="Prestart",
        assignee_name="Angela Oliver, Joanne Derecourt",
        sequence=33,
        checklist=[
            ChecklistItem(text="Meeting requested"),
            ChecklistItem(text="Meeting confirmed"),
            ChecklistItem(text="Meeting complete")
        ]
    ))
    
    # Task 34: Prestart variations logged
    tasks.append(PreSiteTask(
        name="Prestart variations logged",
        category="Pre Site",
        department="Prestart",
        assignee_name="Angela Oliver, Joanne Derecourt",
        sequence=34,
        checklist=[]
    ))
    
    # Task 35: Prestart variations pricing
    tasks.append(PreSiteTask(
        name="Prestart variations pricing",
        category="Pre Site",
        department="Estimating",
        assignee_name="Angela Oliver, Joanne Derecourt",
        sequence=35,
        checklist=[
            ChecklistItem(text="Quotes requested"),
            ChecklistItem(text="Quotes received"),
            ChecklistItem(text="Quotes saved in client file"),
            ChecklistItem(text="Checked")
        ]
    ))
    
    # Task 36: Prestart variations sign-off
    tasks.append(PreSiteTask(
        name="Prestart variations sign-off",
        category="Pre Site",
        department="Prestart",
        assignee_name="Angela Oliver, Joanne Derecourt",
        sequence=36,
        checklist=[
            ChecklistItem(text="Variations submitted to Client"),
            ChecklistItem(text="Variations signed by Client"),
            ChecklistItem(text="Variations signed by Danmar")
        ]
    ))
    
    # Task 37: Final plans requested
    tasks.append(PreSiteTask(
        name="Final plans requested",
        category="Pre Site",
        department="Prestart",
        assignee_name="Angela Oliver, Joanne Derecourt",
        sequence=37,
        checklist=[]
    ))
    
    # Task 38: Generate final plans
    tasks.append(PreSiteTask(
        name="Generate final plans",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=38,
        checklist=[
            ChecklistItem(text="Final plans checked"),
            ChecklistItem(text="Final plans submitted to Client Liaison")
        ]
    ))
    
    # Task 39: Final plans sign-off
    tasks.append(PreSiteTask(
        name="Final plans sign-off",
        category="Pre Site",
        department="Prestart",
        assignee_name="Angela Oliver, Joanne Derecourt",
        sequence=39,
        checklist=[
            ChecklistItem(text="Final plans checked"),
            ChecklistItem(text="Final plans submitted to Client"),
            ChecklistItem(text="Final plans signed by Client"),
            ChecklistItem(text="Final plans signed by Danmar")
        ]
    ))
    
    # Task 40: Building permit
    tasks.append(PreSiteTask(
        name="Building permit",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=40,
        checklist=[ChecklistItem(text="Requested")]
    ))
    
    # Task 41: Crossover application
    tasks.append(PreSiteTask(
        name="Crossover application",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=41,
        checklist=[
            ChecklistItem(text="Requested"),
            ChecklistItem(text="Checked")
        ]
    ))
    
    # Task 42: CTF levy paid
    tasks.append(PreSiteTask(
        name="CTF levy paid",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=42,
        checklist=[]
    ))
    
    # Task 43: Indemnity
    tasks.append(PreSiteTask(
        name="Indemnity",
        category="Pre Site",
        department="Drafting",
        assignee_name="Carl Anderson",
        sequence=43,
        checklist=[]
    ))
    
    # Task 44: Balance of deposit claim
    tasks.append(PreSiteTask(
        name="Balance of deposit claim",
        category="Pre Site",
        department="Accounts",
        assignee_name="Maureen van Aarde",
        sequence=44,
        checklist=[
            ChecklistItem(text="Issued"),
            ChecklistItem(text="Paid")
        ]
    ))
    
    return [task.model_dump() for task in tasks]

@api_router.post("/presite-jobs", response_model=PreSiteJob)
async def create_presite_job(job_input: PreSiteJobCreate, current_user: dict = Depends(get_current_user)):
    """Create a new presite job and corresponding project with 44 automated tasks"""
    # Check if job_no already exists
    existing = await db.presite_jobs.find_one({"job_no": job_input.job_no})
    if existing:
        raise HTTPException(status_code=400, detail="Job number already exists")
    
    # Create job with 44 automated tasks
    job_obj = PreSiteJob(**job_input.model_dump())
    job_obj.tasks = create_presite_tasks()
    
    # Load onsite tasks template based on job_type
    job_type = job_input.job_type if hasattr(job_input, 'job_type') else 'single_storey'
    template_id = 'single_storey_template'  # Default
    
    if job_type == 'double_storey':
        template_id = 'double_storey_template'
    elif job_type == 'single_storey':
        template_id = 'single_storey_template'
    # For 'other', we don't load any template
    
    onsite_tasks = []
    
    # Load template if not 'other'
    if job_type != 'other':
        template = await db.onsite_task_templates.find_one({'id': template_id})
        
        # If double_storey template doesn't exist, fall back to single_storey
        if not template and job_type == 'double_storey':
            template = await db.onsite_task_templates.find_one({'id': 'single_storey_template'})
        
        if template and template.get('tasks'):
            onsite_tasks = template['tasks']
            # Ensure all tasks have proper IDs
            for task in onsite_tasks:
                if 'id' not in task or not task['id']:
                    task['id'] = str(uuid.uuid4())
    
    # Create corresponding project with onsite tasks pre-loaded
    project_data = {
        "id": str(uuid.uuid4()),
        "name": f"{job_input.job_no} - {job_input.client_name}",
        "client_id": current_user['id'],  # Use current user as placeholder
        "client_name": job_input.client_name,
        "address": job_input.site_address,
        "status": "planning",  # Start with planning status
        "start_date": job_input.ppa_signed_date,
        "budget": job_input.contract_value if job_input.contract_value else 0.0,
        "supervisor_id": None,
        "supervisor_name": None,
        "description": f"PreSite Job - Rep: {job_input.rep}",
        "completion_percentage": 0,
        "onsite_tasks": onsite_tasks,  # Pre-load onsite tasks based on job type
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.projects.insert_one(project_data)
    job_obj.project_id = project_data["id"]
    
    doc = job_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.presite_jobs.insert_one(doc)
    return job_obj

@api_router.get("/presite-jobs", response_model=List[PreSiteJob])
async def get_presite_jobs(current_user: dict = Depends(get_current_user)):
    """Get all presite jobs"""
    jobs = await db.presite_jobs.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for job in jobs:
        if isinstance(job.get('created_at'), str):
            job['created_at'] = datetime.fromisoformat(job['created_at'])
        if isinstance(job.get('updated_at'), str):
            job['updated_at'] = datetime.fromisoformat(job['updated_at'])
    return jobs

@api_router.get("/presite-jobs/{job_id}", response_model=PreSiteJob)
async def get_presite_job(job_id: str, current_user: dict = Depends(get_current_user)):
    """Get a specific presite job by ID"""
    job = await db.presite_jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="PreSite job not found")
    
    if isinstance(job.get('created_at'), str):
        job['created_at'] = datetime.fromisoformat(job['created_at'])
    if isinstance(job.get('updated_at'), str):
        job['updated_at'] = datetime.fromisoformat(job['updated_at'])
    
    return PreSiteJob(**job)

@api_router.put("/presite-jobs/{job_id}", response_model=PreSiteJob)
async def update_presite_job(job_id: str, job_update: PreSiteJobUpdate, current_user: dict = Depends(get_current_user)):
    """Update a presite job"""
    job = await db.presite_jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="PreSite job not found")
    
    update_data = {k: v for k, v in job_update.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    # If status is being changed to "onsite", load onsite tasks template for the project
    if update_data.get('status') == 'onsite' and job.get('status') != 'onsite':
        project_id = job.get('project_id')
        if project_id:
            # Determine which template to load based on job_type
            job_type = job.get('job_type', 'single_storey')
            template_id = 'single_storey_template'  # Default
            
            if job_type == 'double_storey':
                template_id = 'double_storey_template'
            elif job_type == 'single_storey':
                template_id = 'single_storey_template'
            # For 'other', we don't load any template (manual task management)
            
            onsite_tasks = []
            
            # Only load template if not 'other'
            if job_type != 'other':
                template = await db.onsite_task_templates.find_one({'id': template_id})
                
                # If double_storey template doesn't exist, fall back to single_storey
                if not template and job_type == 'double_storey':
                    template = await db.onsite_task_templates.find_one({'id': 'single_storey_template'})
                
                if template and template.get('tasks'):
                    onsite_tasks = template['tasks']
                    # Ensure all tasks have proper IDs
                    for task in onsite_tasks:
                        if 'id' not in task or not task['id']:
                            task['id'] = str(uuid.uuid4())
            
            # Update project with onsite tasks and in_progress status
            await db.projects.update_one(
                {"id": project_id},
                {"$set": {
                    "status": "in_progress",
                    "onsite_tasks": onsite_tasks,
                    "completion_percentage": 0,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
    
    await db.presite_jobs.update_one({"id": job_id}, {"$set": update_data})
    
    updated_job = await db.presite_jobs.find_one({"id": job_id}, {"_id": 0})
    if isinstance(updated_job.get('created_at'), str):
        updated_job['created_at'] = datetime.fromisoformat(updated_job['created_at'])
    if isinstance(updated_job.get('updated_at'), str):
        updated_job['updated_at'] = datetime.fromisoformat(updated_job['updated_at'])
    
    return PreSiteJob(**updated_job)

@api_router.delete("/presite-jobs/{job_id}")
async def delete_presite_job(job_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a presite job"""
    result = await db.presite_jobs.delete_one({"id": job_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="PreSite job not found")
    return {"success": True, "message": "PreSite job deleted successfully"}

@api_router.put("/presite-jobs/{job_id}/tasks/{task_id}")
async def update_presite_task(
    job_id: str, 
    task_id: str, 
    task_update: dict,
    current_user: dict = Depends(get_current_user)
):
    """Update a specific task including checklist items"""
    job = await db.presite_jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="PreSite job not found")
    
    # Find the task
    tasks = job.get('tasks', [])
    task_index = None
    
    for idx, task in enumerate(tasks):
        if task['id'] == task_id:
            task_index = idx
            break
    
    if task_index is None:
        raise HTTPException(status_code=404, detail="Task not found")
    
    current_task = tasks[task_index]
    
    # Update checklist if provided
    if 'checklist' in task_update:
        tasks[task_index]['checklist'] = task_update['checklist']
        
    # Check if all checklist items are completed
    all_checklist_complete = all(
        item.get('completed', False) 
        for item in tasks[task_index].get('checklist', [])
    ) if tasks[task_index].get('checklist') else True
    
    # Update status
    if 'status' in task_update:
        new_status = task_update['status']
        old_status = current_task.get('status')
        
        # Start task - set date_started
        if new_status == 'in_progress' and old_status == 'pending':
            tasks[task_index]['status'] = 'in_progress'
            tasks[task_index]['date_started'] = datetime.now(timezone.utc).isoformat()
        
        # Complete task - only if all checklist items are done
        elif new_status == 'completed':
            if not all_checklist_complete:
                raise HTTPException(status_code=400, detail="All checklist items must be completed before marking task as complete")
            
            tasks[task_index]['status'] = 'completed'
            tasks[task_index]['date_completed'] = datetime.now(timezone.utc).isoformat()
            
            # Auto-start next task
            if task_index + 1 < len(tasks):
                if tasks[task_index + 1]['status'] == 'pending':
                    tasks[task_index + 1]['status'] = 'in_progress'
                    tasks[task_index + 1]['date_started'] = datetime.now(timezone.utc).isoformat()
    
    # Check if ALL presite tasks are now completed
    all_tasks_completed = all(task.get('status') == 'completed' for task in tasks)
    
    update_data = {
        "tasks": tasks, 
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # If all tasks completed, transition to Onsite Projects
    if all_tasks_completed and job.get('status') not in ['onsite', 'completed']:
        update_data['status'] = 'onsite'
        
        # Update the associated project status to "in_progress" (onsite)
        if job.get('project_id'):
            # Determine which template to load based on job_type
            job_type = job.get('job_type', 'single_storey')
            template_id = 'single_storey_template'  # Default
            
            if job_type == 'double_storey':
                template_id = 'double_storey_template'
            elif job_type == 'single_storey':
                template_id = 'single_storey_template'
            # For 'other', we don't load any template (manual task management)
            
            onsite_tasks = []
            
            # Only load template if not 'other'
            if job_type != 'other':
                template = await db.onsite_task_templates.find_one({'id': template_id})
                
                # If double_storey template doesn't exist, fall back to single_storey
                if not template and job_type == 'double_storey':
                    template = await db.onsite_task_templates.find_one({'id': 'single_storey_template'})
                
                if template and template.get('tasks'):
                    onsite_tasks = template['tasks']
                    # Ensure all tasks have proper IDs
                    for task in onsite_tasks:
                        if 'id' not in task or not task['id']:
                            task['id'] = str(uuid.uuid4())
            
            await db.projects.update_one(
                {"id": job['project_id']},
                {"$set": {
                    "status": "in_progress",
                    "completion_percentage": 0,  # Reset for onsite phase
                    "onsite_tasks": onsite_tasks,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
    
    # Update the database
    await db.presite_jobs.update_one(
        {"id": job_id},
        {"$set": update_data}
    )
    
    response_message = "Task updated successfully"
    if all_tasks_completed and update_data.get('status') == 'onsite':
        response_message = "All presite tasks completed! Job has been moved to Onsite Projects."
    
    return {
        "success": True, 
        "message": response_message, 
        "task": tasks[task_index],
        "all_tasks_completed": all_tasks_completed
    }

@api_router.get("/presite-jobs/status/presite", response_model=List[PreSiteJob])
async def get_presite_status_jobs(current_user: dict = Depends(get_current_user)):
    """Get all jobs that have reached presite status"""
    jobs = await db.presite_jobs.find({"status": "presite"}, {"_id": 0}).sort("updated_at", -1).to_list(1000)
    for job in jobs:
        if isinstance(job.get('created_at'), str):
            job['created_at'] = datetime.fromisoformat(job['created_at'])
        if isinstance(job.get('updated_at'), str):
            job['updated_at'] = datetime.fromisoformat(job['updated_at'])
    return jobs

@api_router.post("/presite-jobs/{job_id}/notes")
async def add_note_to_job(
    job_id: str,
    note_request: AddNoteRequest,
    current_user: dict = Depends(get_current_user)
):
    """Add a note to a presite job"""
    job = await db.presite_jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="PreSite job not found")
    
    # Create new note
    new_note = JobNote(
        text=note_request.text,
        author_name=current_user['name'],
        author_id=current_user['id']
    )
    
    # Convert note to dict and format datetime
    note_dict = new_note.model_dump()
    note_dict['created_at'] = note_dict['created_at'].isoformat()
    
    # Add note to job
    notes = job.get('notes', [])
    notes.append(note_dict)
    
    await db.presite_jobs.update_one(
        {"id": job_id},
        {"$set": {"notes": notes, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"success": True, "message": "Note added successfully", "note": note_dict}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()