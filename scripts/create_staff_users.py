#!/usr/bin/env python3
"""
Script to create staff users from the Danmar staff list
"""
import asyncio
import sys
import os
sys.path.insert(0, '/app/backend')

from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from datetime import datetime, timezone
import uuid

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Staff data with departments and access levels
STAFF_DATA = [
    {"name": "Sharon White", "department": "Accounts", "role": "admin", "email": "sharon.white@danmar.com"},
    {"name": "Maureen van Aarde", "department": "Accounts", "role": "admin", "email": "maureen.vanaarde@danmar.com"},
    {"name": "Gordana Ceranic", "department": "Accounts", "role": "admin", "email": "gordana.ceranic@danmar.com"},
    {"name": "Angela Oliver", "department": "Prestart", "role": "admin", "email": "angela.oliver@danmar.com"},
    {"name": "Joannne Derecourt", "department": "Prestart", "role": "admin", "email": "joannne.derecourt@danmar.com"},
    {"name": "Susan Small", "department": "Prestart", "role": "admin", "email": "susan.small@danmar.com"},
    {"name": "Mark van Aarde", "department": "Contracts", "role": "admin", "email": "mark.vanaarde@danmar.com"},
    {"name": "Ravi Mariappa", "department": "Developments", "role": "admin", "email": "ravi.mariappa@danmar.com"},
    {"name": "Sri Missula", "department": "Developments", "role": "admin", "email": "sri.missula@danmar.com"},
    {"name": "Woon Kian Chong", "department": "Developments", "role": "admin", "email": "woon.chong@danmar.com"},
    {"name": "Stephanie Thynne", "department": "Developments", "role": "admin", "email": "stephanie.thynne@danmar.com"},
    {"name": "Wesley Brown", "department": "Developments", "role": "supervisor", "email": "wesley.brown@danmar.com"},
    {"name": "Carl Anderson", "department": "Developments", "role": "admin", "email": "carl.anderson@danmar.com"},
    {"name": "Victor Cortez", "department": "Developments", "role": "admin", "email": "victor.cortez@danmar.com"},
    {"name": "Jesus Ziegler", "department": "Developments", "role": "admin", "email": "jesus.ziegler@danmar.com"},
    {"name": "Duc Pham", "department": "Developments", "role": "admin", "email": "duc.pham@danmar.com"},
    {"name": "Gary Henderson", "department": "Developments", "role": "admin", "email": "gary.henderson@danmar.com"},
    {"name": "Ellie Eley", "department": "Developments", "role": "admin", "email": "ellie.eley@danmar.com"},
    {"name": "Chris Pontin", "department": "Developments", "role": "admin", "email": "chris.pontin@danmar.com"},
    {"name": "Paul Colangelo", "department": "Developments", "role": "admin", "email": "paul.colangelo@danmar.com"},
    {"name": "Ben White", "department": "Management", "role": "admin", "email": "ben.white@danmar.com"},
    {"name": "Rob Williams", "department": "Management", "role": "admin", "email": "rob.williams@danmar.com"},
    {"name": "Nigel Venters", "department": "Management", "role": "admin", "email": "nigel.venters@danmar.com"},
    {"name": "Craig Shales", "department": "Post Construction", "role": "admin", "email": "craig.shales@danmar.com"},
    {"name": "Mitchell Humphrey", "department": "Post Construction", "role": "admin", "email": "mitchell.humphrey@danmar.com"},
    {"name": "Lyndy Parrish", "department": "Reception", "role": "admin", "email": "lyndy.parrish@danmar.com"},
    {"name": "Matthew Alban", "department": "Sales", "role": "admin", "email": "matthew.alban@danmar.com"},
    {"name": "Yvonne Treasure", "department": "Sales", "role": "admin", "email": "yvonne.treasure@danmar.com"},
    {"name": "Neil Doran", "department": "Scheduling", "role": "admin", "email": "neil.doran@danmar.com"},
    {"name": "Warren Miller", "department": "Scheduling", "role": "admin", "email": "warren.miller@danmar.com"},
    {"name": "Barry McKenna", "department": "Scheduling", "role": "admin", "email": "barry.mckenna@danmar.com"},
    {"name": "Liam Grey", "department": "Scheduling", "role": "admin", "email": "liam.grey@danmar.com"},
]

async def create_staff_users():
    """Create all staff users in the database"""
    # Connect to MongoDB
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    db_name = os.environ.get('DB_NAME', 'test_database')
    
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print(f"Connected to database: {db_name}")
    print(f"Creating {len(STAFF_DATA)} staff users...")
    
    # Default password for all staff (they can change it later)
    default_password = "ClickHome2025!"
    password_hash = pwd_context.hash(default_password)
    
    created_count = 0
    skipped_count = 0
    
    for staff in STAFF_DATA:
        # Check if user already exists
        existing = await db.users.find_one({"email": staff["email"]})
        if existing:
            print(f"⏭️  Skipped: {staff['name']} - already exists")
            skipped_count += 1
            continue
        
        # Create user document
        user_doc = {
            "id": str(uuid.uuid4()),
            "name": staff["name"],
            "email": staff["email"],
            "password_hash": password_hash,
            "role": staff["role"],
            "phone": "",
            "company": f"Danmar - {staff['department']}",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.users.insert_one(user_doc)
        print(f"✅ Created: {staff['name']} ({staff['department']}) - {staff['role']}")
        created_count += 1
    
    print(f"\n✨ Done! Created {created_count} users, skipped {skipped_count} existing users")
    print(f"\n🔑 Default password for all staff: {default_password}")
    print("   Staff can login and change their password later")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_staff_users())
