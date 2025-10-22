import asyncio
import sys
import os
from datetime import datetime, timezone
import uuid

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv('/app/backend/.env')

async def backfill_projects():
    """Create projects for existing presite jobs that don't have them"""
    
    # Connect to MongoDB
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(mongo_url)
    db = client.test_database
    
    print("🔍 Checking for presite jobs without projects...")
    
    # Get all presite jobs
    presite_jobs = await db.presite_jobs.find({}).to_list(None)
    print(f"Found {len(presite_jobs)} presite jobs")
    
    created_count = 0
    updated_count = 0
    
    for job in presite_jobs:
        job_id = job.get('id')
        project_id = job.get('project_id')
        
        # Check if job has a project_id and if that project exists
        if project_id:
            existing_project = await db.projects.find_one({"id": project_id})
            if existing_project:
                print(f"✅ Job {job.get('job_no')} already has project {project_id}")
                continue
            else:
                print(f"⚠️  Job {job.get('job_no')} has project_id but project doesn't exist")
        
        # Create new project for this job
        print(f"📝 Creating project for job {job.get('job_no')}")
        
        # Calculate status based on tasks
        tasks = job.get('tasks', [])
        completed_tasks = sum(1 for t in tasks if t.get('status') == 'completed')
        total_tasks = len(tasks)
        completion_percentage = int((completed_tasks / total_tasks) * 100) if total_tasks > 0 else 0
        
        # Determine status
        if completed_tasks == total_tasks:
            status = "in_progress"
        elif completed_tasks >= 16:
            status = "presite"
        else:
            status = "planning"
        
        new_project_id = str(uuid.uuid4())
        project_data = {
            "id": new_project_id,
            "name": f"{job.get('job_no')} - {job.get('client_name')}",
            "client_id": "admin_placeholder",  # Placeholder
            "client_name": job.get('client_name'),
            "address": job.get('site_address'),
            "status": status,
            "start_date": job.get('ppa_signed_date'),
            "budget": job.get('contract_value', 0.0) if job.get('contract_value') else 0.0,
            "supervisor_id": None,
            "supervisor_name": None,
            "description": f"PreSite Job - Rep: {job.get('rep')}",
            "completion_percentage": completion_percentage,
            "created_at": job.get('created_at', datetime.now(timezone.utc).isoformat())
        }
        
        # Insert project
        await db.projects.insert_one(project_data)
        created_count += 1
        
        # Update presite job with project_id
        await db.presite_jobs.update_one(
            {"id": job_id},
            {"$set": {"project_id": new_project_id}}
        )
        updated_count += 1
        
        print(f"  ✅ Created project '{project_data['name']}' with {completion_percentage}% completion")
    
    print(f"\n🎉 Backfill complete!")
    print(f"   - Created {created_count} projects")
    print(f"   - Updated {updated_count} presite jobs")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(backfill_projects())
