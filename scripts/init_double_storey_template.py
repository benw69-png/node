import asyncio
import sys
import os
import csv
import uuid
from datetime import datetime, timezone

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv('/app/backend/.env')

async def init_double_storey_tasks():
    """Initialize double storey onsite tasks template from CSV"""
    
    # Connect to MongoDB
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(mongo_url)
    db = client.test_database
    
    print("📋 Loading double storey timeline from CSV...")
    
    tasks = []
    csv_path = '/app/double_storey_timeline_2025.csv'
    
    with open(csv_path, 'r', encoding='utf-8-sig') as f:
        reader = csv.reader(f)
        rows = list(reader)
        
        for row in rows:
            # Skip if all cells are empty
            if not any(cell.strip() for cell in row):
                continue
            
            # Check if this is a task row (has department and item)
            if len(row) > 3 and row[0].strip() and row[3].strip():
                department = row[0].strip()
                item = row[3].strip()
                
                # Skip header rows
                if department.lower() != 'description' and item.lower() != 'item':
                    tasks.append({
                        'id': str(uuid.uuid4()),
                        'task_number': len(tasks) + 1,
                        'name': item,
                        'department': department,
                        'status': 'pending',  # pending, in_progress, completed
                        'date_started': None,
                        'date_completed': None,
                        'date_ordered': None,
                        'assignee': None,
                        'notes': ''
                    })
    
    print(f"✅ Loaded {len(tasks)} tasks from CSV")
    
    # Create or update the template in database
    template = {
        'id': 'double_storey_template',
        'name': 'Double Storey Home Timeline',
        'description': 'Complete timeline for double storey home construction',
        'tasks': tasks,
        'created_at': datetime.now(timezone.utc).isoformat(),
        'updated_at': datetime.now(timezone.utc).isoformat()
    }
    
    # Check if template already exists
    existing = await db.onsite_task_templates.find_one({'id': 'double_storey_template'})
    
    if existing:
        await db.onsite_task_templates.replace_one(
            {'id': 'double_storey_template'},
            template
        )
        print("✅ Updated existing double storey template")
    else:
        await db.onsite_task_templates.insert_one(template)
        print("✅ Created new double storey template")
    
    print(f"\n📊 Template Summary:")
    print(f"   Template ID: double_storey_template")
    print(f"   Total Tasks: {len(tasks)}")
    
    # Show sample tasks
    print(f"\n   Sample Tasks:")
    for task in tasks[:5]:
        print(f"   {task['task_number']}. [{task['department']}] {task['name']}")
    print(f"   ...")
    for task in tasks[-3:]:
        print(f"   {task['task_number']}. [{task['department']}] {task['name']}")
    
    # Show departments
    departments = {}
    for task in tasks:
        dept = task['department']
        departments[dept] = departments.get(dept, 0) + 1
    
    print(f"\n   Departments: {len(departments)}")
    print(f"   Top departments:")
    for dept, count in sorted(departments.items(), key=lambda x: x[1], reverse=True)[:8]:
        print(f"     - {dept}: {count} tasks")
    
    client.close()
    print("\n🎉 Double storey template initialized successfully!")

if __name__ == "__main__":
    asyncio.run(init_double_storey_tasks())
