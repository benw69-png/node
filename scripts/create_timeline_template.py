#!/usr/bin/env python3
"""
Script to create onsite task templates from the double storey timeline CSV
"""
import asyncio
import sys
import os
sys.path.insert(0, '/app/backend')

from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone
import uuid

# Double Storey Timeline Tasks (151 tasks)
ONSITE_TASKS = [
    {"sequence": 1, "name": "Re-Peg Site", "category": "Preliminaries"},
    {"sequence": 2, "name": "Earthworks", "category": "Siteworks"},
    {"sequence": 3, "name": "Compaction", "category": "Siteworks"},
    {"sequence": 4, "name": "Site Set Out", "category": "Preliminaries"},
    {"sequence": 5, "name": "Temp Power Install", "category": "Temporary Power"},
    {"sequence": 6, "name": "Footings & Slab Poured", "category": "Concretor Labour"},
    {"sequence": 7, "name": "Drains & Soakwells install", "category": "Drains Plumbing"},
    {"sequence": 8, "name": "Slab clean & soil removal 1st", "category": "Site Clean"},
    {"sequence": 9, "name": "Parapet Pins", "category": "Preliminaries"},
    {"sequence": 10, "name": "W/C /Shed Delivery", "category": "Plant & Hire"},
    {"sequence": 11, "name": "Brick Load GF", "category": "Brick Cartage"},
    {"sequence": 12, "name": "Bricklayers Sand GF", "category": "Sand"},
    {"sequence": 13, "name": "Metal Door Frame Delivery GF", "category": "Metal Door Frames"},
    {"sequence": 14, "name": "Window Frame Delivery GF", "category": "Windows"},
    {"sequence": 15, "name": "GF Lintels & Tbars", "category": "Lintels"},
    {"sequence": 16, "name": "Brick Hardware GF", "category": "Hardware Bricks"},
    {"sequence": 17, "name": "Timber Door Frame Delivery", "category": "Joinery Frames"},
    {"sequence": 18, "name": "Scaffolding Brickies Kit Delivery", "category": "Scaffolding"},
    {"sequence": 19, "name": "Temp Fence Install", "category": "Temporary Fencing"},
    {"sequence": 20, "name": "Bricklayer Start GF", "category": "Bricklayer"},
    {"sequence": 21, "name": "Cavity Wall Insulation GF", "category": "Cavity Insulation"},
    {"sequence": 22, "name": "Termite CavTec", "category": "Pest Control"},
    {"sequence": 23, "name": "Column Install GF", "category": "Site Welding / Structural Steel"},
    {"sequence": 24, "name": "Weld T Bars GF", "category": "Site Welding / Structural Steel"},
    {"sequence": 25, "name": "Bricklayer finish GF & Check", "category": "Bricklayer"},
    {"sequence": 26, "name": "Formwork 2nd slab install", "category": "Formworker"},
    {"sequence": 27, "name": "Safety rail Install", "category": "Safety Rail"},
    {"sequence": 28, "name": "Steel Fixer", "category": "Steel Fixing"},
    {"sequence": 29, "name": "Plumb 2storey Sus Slab 10%", "category": "Plumbing"},
    {"sequence": 30, "name": "Electrician 2 storey slab", "category": "Electrician"},
    {"sequence": 31, "name": "Communications 2nd storey slab", "category": "Phone Point"},
    {"sequence": 32, "name": "Formwork Stair Install", "category": "Formworker"},
    {"sequence": 33, "name": "Steel Engineers Inspection", "category": "Steel Fixing"},
    {"sequence": 34, "name": "Sus Slab Labour 2storey", "category": "Concretor Labour"},
    {"sequence": 35, "name": "Formwork slab strip & Cure", "category": "Formworker"},
    {"sequence": 36, "name": "Safety Rail Removal", "category": "Safety Rail"},
    {"sequence": 37, "name": "Scaffolding Base Out", "category": "Scaffolding"},
    {"sequence": 38, "name": "Brick Cart Load UF", "category": "Brick Cartage"},
    {"sequence": 39, "name": "Hoist delivery", "category": "Hoist"},
    {"sequence": 40, "name": "Bricklayers Sand UF", "category": "Sand"},
    {"sequence": 41, "name": "Brick Hardware UF", "category": "Hardware Bricks"},
    {"sequence": 42, "name": "Metal Door Frame Delivery UF", "category": "Metal Door Frames"},
    {"sequence": 43, "name": "Window Frame Delivery UF", "category": "Windows"},
    {"sequence": 44, "name": "UF Lintels & Tbars", "category": "Lintels"},
    {"sequence": 45, "name": "Cavity Wall Insulation UF", "category": "Cavity Insulation"},
    {"sequence": 46, "name": "Column Install UF", "category": "Site Welding / Structural Steel"},
    {"sequence": 47, "name": "Bricklayer Start UF", "category": "Bricklayer"},
    {"sequence": 48, "name": "Weld T Bars UF", "category": "Site Welding / Structural Steel"},
    {"sequence": 49, "name": "Bricklayer UF Bwork check", "category": "Bricklayer"},
    {"sequence": 50, "name": "Scaffolding Brickies Kit Pick Up", "category": "Scaffolding"},
    {"sequence": 51, "name": "Shed Pick Up", "category": "Plant & Hire"},
    {"sequence": 52, "name": "Scaffolding second lift up", "category": "Scaffolding"},
    {"sequence": 53, "name": "Steel Beams UF", "category": "Roof Steel"},
    {"sequence": 54, "name": "Cabinet booking 1", "category": "Cabinet Maker"},
    {"sequence": 55, "name": "Roof Timber UF", "category": "Roof Timber"},
    {"sequence": 56, "name": "Roof Carpenter Install UF", "category": "Roof & Wall Carpenter"},
    {"sequence": 57, "name": "Roof Tie Down UF", "category": "Site Welding / Structural Steel"},
    {"sequence": 58, "name": "Plumb Tube out UF", "category": "Plumbing"},
    {"sequence": 59, "name": "Electrician 2storey tube out", "category": "Electrician"},
    {"sequence": 60, "name": "Communication Tube Out", "category": "Phone Point"},
    {"sequence": 61, "name": "R/C Measure UF", "category": "Roof Cover"},
    {"sequence": 62, "name": "R/C Install UF", "category": "Roof Cover"},
    {"sequence": 63, "name": "UF T/Down photos sent", "category": "Site Welding / Structural Steel"},
    {"sequence": 64, "name": "Aerial UF", "category": "Phone Point"},
    {"sequence": 65, "name": "Solar Panel Install", "category": "Solar - Items"},
    {"sequence": 66, "name": "Scaffolding second lift down", "category": "Scaffolding"},
    {"sequence": 67, "name": "Plastering Sand UF", "category": "Sand"},
    {"sequence": 68, "name": "Plaster Float Int UF", "category": "Plasterer"},
    {"sequence": 69, "name": "Aircon UF Prelay", "category": "Airconditioning"},
    {"sequence": 70, "name": "Ceilings UF Install", "category": "Ceilings & Wall Lining"},
    {"sequence": 71, "name": "Ext Render Float Coat UF", "category": "Plasterer"},
    {"sequence": 72, "name": "Plaster Set UF", "category": "Plasterer"},
    {"sequence": 73, "name": "External Acrylic Render UF", "category": "External Rendered Finishes"},
    {"sequence": 74, "name": "Glazing install UF", "category": "Windows"},
    {"sequence": 75, "name": "Brickclean UF", "category": "Brickcleaning"},
    {"sequence": 76, "name": "Downpipe Install UF", "category": "Roof Cover"},
    {"sequence": 77, "name": "Painter UF external", "category": "Painter"},
    {"sequence": 78, "name": "UF Window Clean", "category": "Internal Clean"},
    {"sequence": 79, "name": "Scaffolding removed", "category": "Scaffolding"},
    {"sequence": 80, "name": "Hoist removal", "category": "Hoist"},
    {"sequence": 81, "name": "Bricklayer Garage - GF Brickwork", "category": "Bricklayer"},
    {"sequence": 82, "name": "Site Clean scaff drop 3rd", "category": "Site Clean"},
    {"sequence": 83, "name": "Roof Timber GF", "category": "Roof Timber"},
    {"sequence": 84, "name": "Steel Beams GF", "category": "Roof Steel"},
    {"sequence": 85, "name": "Roof Carpenter Install GF", "category": "Roof & Wall Carpenter"},
    {"sequence": 86, "name": "Roof Tie Down GF", "category": "Site Welding / Structural Steel"},
    {"sequence": 87, "name": "Plumb Tube Out GF", "category": "Plumbing"},
    {"sequence": 88, "name": "Electrician Tube Out gf", "category": "Electrician"},
    {"sequence": 89, "name": "R/C Measure GF", "category": "Roof Cover"},
    {"sequence": 90, "name": "GF T/Down photos sent", "category": "Site Welding / Structural Steel"},
    {"sequence": 91, "name": "R/C Install GF", "category": "Roof Cover"},
    {"sequence": 92, "name": "Aircon GF Prelays", "category": "Airconditioning"},
    {"sequence": 93, "name": "Plasterers Sand GF", "category": "Sand"},
    {"sequence": 94, "name": "Plaster Float GF", "category": "Plasterer"},
    {"sequence": 95, "name": "Ceilings GF Install", "category": "Ceilings & Wall Lining"},
    {"sequence": 96, "name": "Ext Render Float Coat GF", "category": "Plasterer"},
    {"sequence": 97, "name": "Cabinets Measure", "category": "Cabinet Maker"},
    {"sequence": 98, "name": "Plaster Set GF", "category": "Plasterer"},
    {"sequence": 99, "name": "External Acrylic Render GF", "category": "External Rendered Finishes"},
    {"sequence": 100, "name": "Balustrading measure", "category": "Balustrading"},
    {"sequence": 101, "name": "Site Clean lock up 4th", "category": "Site Clean"},
    {"sequence": 102, "name": "Glazing Lock Up GF", "category": "Windows"},
    {"sequence": 103, "name": "Shelving/ Moulding/ Doors delivery", "category": "Mouldings"},
    {"sequence": 104, "name": "Fixing Carpenter Lock up & 1st Fix", "category": "Fixing Carpenter"},
    {"sequence": 105, "name": "Temp Fence Removal", "category": "Temporary Fencing"},
    {"sequence": 106, "name": "Painter Spray Out", "category": "Painter"},
    {"sequence": 107, "name": "Bath Sani Set delivery", "category": "Sanitary Ware"},
    {"sequence": 108, "name": "Plumb Sani Set", "category": "Plumbing"},
    {"sequence": 109, "name": "Cabinets Install", "category": "Cabinet Maker"},
    {"sequence": 110, "name": "Stone Benchtop Install", "category": "Stone Benchtop & Splashbacks"},
    {"sequence": 111, "name": "Tiler Screed Install", "category": "Tiles Labour"},
    {"sequence": 112, "name": "Waterproofing Install", "category": "Waterproofing"},
    {"sequence": 113, "name": "Brickclean GF", "category": "Brickcleaning"},
    {"sequence": 114, "name": "Downpipes install GF", "category": "Roof Cover"},
    {"sequence": 115, "name": "Tiles Supply", "category": "Tile Supply"},
    {"sequence": 116, "name": "Tiler Client Meeting", "category": "Tiles Labour"},
    {"sequence": 117, "name": "Tiler Wall & Floor TIle Install", "category": "Tiles Labour"},
    {"sequence": 118, "name": "Built In Robe Doors Install", "category": "Built In Furniture/Robes"},
    {"sequence": 119, "name": "Site Clean grano prep 5th", "category": "Site Clean"},
    {"sequence": 120, "name": "Termite Part B", "category": "Pest Control"},
    {"sequence": 121, "name": "Temp Power Removal", "category": "Temporary Power"},
    {"sequence": 122, "name": "Ceilings Full Height Cornice Install", "category": "Ceilings & Wall Lining"},
    {"sequence": 123, "name": "Screens & Mirrors measure & install", "category": "Screens/Mirrors"},
    {"sequence": 124, "name": "Plumb Chrome fitoff", "category": "Plumbing"},
    {"sequence": 125, "name": "Electrican Fit Off", "category": "Electrician"},
    {"sequence": 126, "name": "Communication FIt Off", "category": "Phone Point"},
    {"sequence": 127, "name": "Grano garage pad", "category": "Grano"},
    {"sequence": 128, "name": "Stormwater Final", "category": "Stormwater"},
    {"sequence": 129, "name": "Garage Doors Measure", "category": "Garage Doors"},
    {"sequence": 130, "name": "Ceiling Insulation install", "category": "Insulation"},
    {"sequence": 131, "name": "Painter Gloss Out", "category": "Painter"},
    {"sequence": 132, "name": "Paving Bricks Delivery", "category": "Paving Bricks"},
    {"sequence": 133, "name": "Paving Labour Install", "category": "Paving Labour"},
    {"sequence": 134, "name": "Bathroom Accessories delivery", "category": "Bathroom Accessories"},
    {"sequence": 135, "name": "Balustrading Install", "category": "Balustrading"},
    {"sequence": 136, "name": "Fixing Carp final fix", "category": "Fixing Carpenter"},
    {"sequence": 137, "name": "Garage Doors Install", "category": "Garage Doors"},
    {"sequence": 138, "name": "Solar Panel Invertor FIt off", "category": "Solar - Items"},
    {"sequence": 139, "name": "Internal Clean Single", "category": "Internal Clean"},
    {"sequence": 140, "name": "Alum Wind Flyscreens", "category": "Windows"},
    {"sequence": 141, "name": "Silicon Seals Single", "category": "Waterproofing"},
    {"sequence": 142, "name": "Final Maintenance", "category": "Maintenance"},
    {"sequence": 143, "name": "Appliances Delivery", "category": "Appliances"},
    {"sequence": 144, "name": "Plumb Appliance Fit Off", "category": "Plumbing"},
    {"sequence": 145, "name": "Electrician appliance fit off", "category": "Electrician"},
    {"sequence": 146, "name": "Rangehood Install", "category": "Rangehood Installation"},
    {"sequence": 147, "name": "Aircon commision", "category": "Airconditioning"},
    {"sequence": 148, "name": "Internal Clean - Re clean", "category": "Internal Clean"},
    {"sequence": 149, "name": "Practical Completion Inspection", "category": "Miscellaneous"},
    {"sequence": 150, "name": "Handover", "category": "Miscellaneous"},
    {"sequence": 151, "name": "Site Clean Final Clean", "category": "Site Clean"}
]

async def create_timeline_template():
    """Create timeline template in database"""
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    db_name = os.environ.get('DB_NAME', 'test_database')
    
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print(f"Creating timeline template: Double Storey 2025 ({len(ONSITE_TASKS)} tasks)")
    
    # Create or update template
    template = {
        "id": str(uuid.uuid4()),
        "name": "Double Storey 2025",
        "description": "Complete construction timeline for double storey homes",
        "tasks": ONSITE_TASKS,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Check if template exists
    existing = await db.timeline_templates.find_one({"name": "Double Storey 2025"})
    if existing:
        await db.timeline_templates.update_one(
            {"name": "Double Storey 2025"},
            {"$set": template}
        )
        print("✅ Updated existing template")
    else:
        await db.timeline_templates.insert_one(template)
        print("✅ Created new template")
    
    print(f"✨ Template ready with {len(ONSITE_TASKS)} onsite tasks")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_timeline_template())
