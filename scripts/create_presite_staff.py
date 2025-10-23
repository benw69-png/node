import asyncio
import sys
import os
from datetime import datetime, timezone

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import bcrypt
import uuid

load_dotenv('/app/backend/.env')

async def create_presite_staff():
    """Create user accounts for presite workflow staff members"""
    
    # Connect to MongoDB
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(mongo_url)
    db = client.test_database
    
    print("🔍 Creating presite staff user accounts...")
    
    # Define staff members from the CSV
    staff_members = [
        {"name": "Mark van Aarde", "email": "mark.vanaarde@danmar.com", "role": "normal", "department": "Administration/Estimating"},
        {"name": "Carl Anderson", "email": "carl.anderson@danmar.com", "role": "normal", "department": "Drafting"},
        {"name": "Maureen van Aarde", "email": "maureen.vanaarde@danmar.com", "role": "normal", "department": "Accounts"},
        {"name": "Angela Oliver", "email": "angela.oliver@danmar.com", "role": "normal", "department": "Prestart"},
        {"name": "Joanne Derecourt", "email": "joanne.derecourt@danmar.com", "role": "normal", "department": "Prestart"},
        {"name": "Paul Colangelo", "email": "paul.colangelo@danmar.com", "role": "normal", "department": "Estimating"},
    ]
    
    default_password = "danmar123"  # Default password for all staff
    hashed_password = bcrypt.hashpw(default_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    created_count = 0
    existing_count = 0
    
    for staff in staff_members:
        # Check if user already exists
        existing_user = await db.users.find_one({"email": staff["email"]})
        
        if existing_user:
            print(f"⚠️  User {staff['name']} ({staff['email']}) already exists")
            existing_count += 1
            continue
        
        # Create new user
        user_data = {
            "id": str(uuid.uuid4()),
            "name": staff["name"],
            "email": staff["email"],
            "password": hashed_password,
            "role": staff["role"],
            "department": staff["department"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.users.insert_one(user_data)
        created_count += 1
        print(f"✅ Created user: {staff['name']} ({staff['email']}) - Department: {staff['department']}")
    
    print(f"\n🎉 Staff account creation complete!")
    print(f"   - Created: {created_count} users")
    print(f"   - Already existed: {existing_count} users")
    print(f"\n   Default password for all users: {default_password}")
    print(f"   Users should change their password after first login")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_presite_staff())
