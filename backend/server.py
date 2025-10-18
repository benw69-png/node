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
    role: str  # admin, supervisor, subcontractor, customer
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

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    client_id: str
    client_name: str
    address: str
    status: str  # planning, in_progress, on_hold, completed
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    budget: float
    supervisor_id: Optional[str] = None
    supervisor_name: Optional[str] = None
    description: Optional[str] = None
    completion_percentage: int = 0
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
    status: str  # pending, in_progress, completed, delayed
    completion_percentage: int = 0
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MilestoneCreate(BaseModel):
    project_id: str
    name: str
    due_date: str
    status: str = "pending"
    notes: Optional[str] = None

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