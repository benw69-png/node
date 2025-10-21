import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone

async def init_job_types():
    """Initialize default job types"""
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(mongo_url)
    db_name = os.environ.get('DB_NAME', 'construction_crm')
    db = client[db_name]
    
    print(f"Using database: {db_name}")
    
    default_job_types = [
        {"id": "single_storey", "name": "single_storey", "display_name": "Single Storey", "created_at": datetime.now(timezone.utc)},
        {"id": "double_storey", "name": "double_storey", "display_name": "Double Storey", "created_at": datetime.now(timezone.utc)},
        {"id": "multi_unit_single", "name": "multi_unit_single", "display_name": "Multi Unit Single", "created_at": datetime.now(timezone.utc)},
        {"id": "multi_unit_double", "name": "multi_unit_double", "display_name": "Multi Unit Double", "created_at": datetime.now(timezone.utc)}
    ]
    
    for job_type in default_job_types:
        existing = await db.job_types.find_one({"name": job_type["name"]})
        if not existing:
            await db.job_types.insert_one(job_type)
            print(f"✅ Added job type: {job_type['display_name']}")
        else:
            print(f"⏭️  Job type already exists: {job_type['display_name']}")
    
    print("\n✅ Job types initialization complete!")
    client.close()

if __name__ == "__main__":
    asyncio.run(init_job_types())
