# Presite to Onsite Projects - Complete Workflow Guide

## 🔄 Automatic Transition Flow

### **Overview**
When all 44 presite tasks are completed, the job **automatically moves** from the Presite section to the **Onsite Projects** page, accessible via the sidebar navigation.

---

## 📋 Step-by-Step Workflow

### **1. New Deal Set Up Phase**
- Navigate to **"New Deal Set Up"** tab in sidebar
- Fill in job details (Job No., Client Name, Site Address, etc.)
- Click **"Create Job"**
- System automatically:
  - ✅ Creates presite job with 44 tasks
  - ✅ Creates linked project in "planning" status
  - ✅ Links both records via `project_id`

---

### **2. Presite Phase**
- Navigate to **"Presite"** tab in sidebar
- Select job to work on
- Double-click row or click **"View Full Details"**
- Work through tasks sequentially:
  - ✅ Check off checklist items
  - ✅ Mark task as complete
  - ✅ Next task auto-starts

**Task Progression:**
- Task 1 → Task 2 → Task 3 ... → Task 44
- Each task has department, assignee, and checklist items
- Date stamps auto-fill on completion

---

### **3. Completion & Automatic Transition** 🎉

**When completing the 44th (final) task:**

1. **User Action:**
   - Completes all checklist items for Task 44
   - Clicks "Mark as Complete"

2. **System Response:**
   ```
   🎉 All presite tasks completed! 
   Job has been moved to Onsite Projects.
   ```
   - Toast notification displays for 6 seconds
   - 3-second countdown begins

3. **Automatic Updates (Backend):**
   - ✅ Presite job status: `presite` → `onsite`
   - ✅ Project status: `presite` → `in_progress`
   - ✅ Project completion: Reset to 0%
   - ✅ Timestamp updated

4. **Automatic Navigation:**
   - After 3 seconds, page redirects to **Onsite Projects**
   - User sees the job in the projects list
   - **"📋 From Presite"** badge visible on project card

---

### **4. Onsite Projects Page**

**Location:** Sidebar → **"Onsite Projects"**

**What You'll See:**
- Project card with all details:
  - Job No. - Client Name
  - **"📋 From Presite"** badge (purple)
  - Status badge showing "in progress"
  - Client information
  - Site address
  - Budget (contract value)
  - Progress bar (0% - ready for onsite tasks)

**What Happens Next:**
- Project is ready for 151-task onsite timeline
- Can assign supervisors
- Track onsite progress
- All presite data preserved and linked

---

## 🔍 Alternative Ways to Move to Onsite

### **Manual Status Change:**
If you need to move a job to onsite without completing all tasks:

1. Go to **"Presite"** page
2. Find the job in the table
3. Click the status dropdown (colored badge)
4. Select **"Onsite Projects"**
5. Job instantly moves to Onsite Projects page

### **From Presite Filters:**
- **"Active"** filter - Shows active presite jobs only
- **"Onsite"** filter - Shows jobs moved to onsite
- Can still access and view completed presite records

---

## 📊 Data Flow Diagram

```
New Deal Set Up
      ↓
[Create Presite Job]
      ↓
[Auto-create Project (planning)]
      ↓
━━━━━━━━━━━━━━━━━━━━━
Presite Phase (44 Tasks)
      ↓
[Task 1] → [Task 2] → ... → [Task 44]
      ↓
[All Tasks Complete]
      ↓
━━━━━━━━━━━━━━━━━━━━━
AUTOMATIC TRANSITION
      ↓
[Status: onsite]
[Project Status: in_progress]
      ↓
[Navigate to Onsite Projects]
      ↓
━━━━━━━━━━━━━━━━━━━━━
Onsite Projects Page
      ↓
[Project Visible with Badge]
      ↓
[Ready for 151 Onsite Tasks]
```

---

## ✅ Verification Checklist

**To confirm the system is working:**

1. [ ] Create a new job via "New Deal Set Up"
2. [ ] Verify job appears in "Presite" page
3. [ ] Open job details
4. [ ] Complete all 44 tasks (or use status dropdown)
5. [ ] Watch for completion notification
6. [ ] Automatic redirect to "Onsite Projects" page
7. [ ] Verify project appears with "From Presite" badge
8. [ ] Check project details match original job data

---

## 🎯 Key Features

### **Automation Benefits:**
- ✅ Zero manual data entry
- ✅ No duplicate project creation
- ✅ Seamless status tracking
- ✅ Complete audit trail
- ✅ Data integrity maintained
- ✅ User-friendly notifications
- ✅ Automatic navigation

### **Data Preservation:**
All information from presite is carried over:
- Job number and client name
- Site address
- Contract value (as budget)
- PPA signed date (as start date)
- Sales rep information
- All 44 completed task records
- Project linkage (project_id)

---

## 🔧 Technical Details

### **Backend Logic** (`server.py`):
```python
# When last task is completed
if all_tasks_completed:
    # Update presite job
    update_data['status'] = 'onsite'
    
    # Update linked project
    await db.projects.update_one(
        {"id": job['project_id']},
        {"$set": {
            "status": "in_progress",
            "completion_percentage": 0
        }}
    )
```

### **Frontend Logic** (`PresiteJobDetails.jsx`):
```javascript
// When task completion response received
if (response.data.all_tasks_completed) {
    toast.success('Job has been moved to Onsite Projects.');
    
    // Auto-navigate after 3 seconds
    setTimeout(() => {
        navigate('/projects');
    }, 3000);
}
```

---

## 📝 Notes

- **Presite records are archived** but still accessible via "Onsite" filter
- **Projects cannot be deleted** from Onsite page without admin permission
- **Status changes are logged** with timestamps
- **All task completion dates** are preserved in presite job record
- **Project ID linkage** allows tracing back to original presite job

---

## 🆘 Troubleshooting

**If job doesn't appear in Onsite Projects:**
1. Check presite job status is "onsite"
2. Verify project_id exists in presite job
3. Check project status is "in_progress"
4. Refresh the Onsite Projects page
5. Look for "From Presite" badge to identify it

**If automatic navigation doesn't happen:**
1. Verify all 44 tasks show "completed" status
2. Check browser console for errors
3. Ensure backend is running (status updates work)
4. Toast notification should appear with countdown

---

## 🎓 Training Tips

**For New Users:**
1. Start with one test job
2. Complete a few tasks to understand workflow
3. Use status dropdown for quick testing
4. Observe the automatic navigation
5. Familiarize yourself with "From Presite" badge

**Best Practices:**
- Complete tasks in sequence
- Don't skip checklist items
- Use notes section for context
- Review job details before marking onsite
- Check Onsite Projects page regularly

---

**System Status:** ✅ FULLY OPERATIONAL

Last Updated: 2025-01-23
