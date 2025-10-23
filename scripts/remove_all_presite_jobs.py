import asyncio
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv('/app/backend/.env')

async def remove_all_presite_jobs():
    """Remove all presite jobs and their associated projects from the database"""
    
    # Connect to MongoDB
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(mongo_url)
    db = client.test_database
    
    print("🔍 Finding all presite jobs...")
    
    # Get all presite jobs
    presite_jobs = await db.presite_jobs.find({}).to_list(None)
    print(f"Found {len(presite_jobs)} presite jobs")
    
    # Collect project IDs
    project_ids = [job.get('project_id') for job in presite_jobs if job.get('project_id')]
    print(f"Found {len(project_ids)} associated projects")
    
    # Delete all presite jobs
    result = await db.presite_jobs.delete_many({})
    print(f"✅ Deleted {result.deleted_count} presite jobs")
    
    # Delete associated projects
    if project_ids:
        project_result = await db.projects.delete_many({"id": {"$in": project_ids}})
        print(f"✅ Deleted {project_result.deleted_count} associated projects")
    
    print(f"\n🎉 Cleanup complete!")
    print(f"   - Total presite jobs removed: {result.deleted_count}")
    print(f"   - Total projects removed: {project_result.deleted_count if project_ids else 0}")
    print(f"\n   Database is now clean and ready for new jobs!")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(remove_all_presite_jobs())
