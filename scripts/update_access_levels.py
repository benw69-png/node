#!/usr/bin/env python3
"""
Update staff user access levels based on CSV data
Admin access = can view everything
Normal access = can only view their tasks
"""
import asyncio
import sys
import os
sys.path.insert(0, '/app/backend')

from motor.motor_asyncio import AsyncIOMotorClient

# Staff with Admin access (from CSV)
ADMIN_ACCESS = [
    "Maureen van Aarde",
    "Mark van Aarde", 
    "Nigel Venters"
]

# All other staff have Normal access (can only see their tasks)

async def update_access_levels():
    """Update user access levels"""
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    db_name = os.environ.get('DB_NAME', 'test_database')
    
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print("Updating staff access levels...")
    
    # Get all staff users
    all_users = await db.users.find({"email": {"$regex": "@danmar.com"}}).to_list(1000)
    
    admin_count = 0
    normal_count = 0
    
    for user in all_users:
        if user['name'] in ADMIN_ACCESS:
            # Admin access - keep role as 'admin'
            await db.users.update_one(
                {"id": user['id']},
                {"$set": {"role": "admin", "access_level": "admin"}}
            )
            print(f"✅ Admin Access: {user['name']}")
            admin_count += 1
        else:
            # Normal access - change role to 'staff' (can only see their tasks)
            await db.users.update_one(
                {"id": user['id']},
                {"$set": {"role": "staff", "access_level": "normal"}}
            )
            print(f"📋 Normal Access: {user['name']}")
            normal_count += 1
    
    print(f"\n✨ Done!")
    print(f"   {admin_count} users with Admin access")
    print(f"   {normal_count} users with Normal access (task-only)")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(update_access_levels())
