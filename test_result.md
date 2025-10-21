#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: "Implement 'New Deal Set Up' and 'Presite' workflow management system. New Deal Set Up tab should allow users to create new jobs with basic information (Job No., Client Name, Site Address, Rep, PPA Signed Date, Contract Value, Client Liaison). Upon creation, automatically generate 24 workflow tasks organized in 4 phases: Planning (3 tasks), Contract (3 tasks), Prestart Variations (9 tasks), and Final Plans (9 tasks). Tasks should auto-progress to the next when completed. Presite page should display all jobs with task progress tracking. When all tasks are completed, job status automatically changes to 'presite'. Everyone should have access to both sections."

backend:
  - task: "PreSiteJob and PreSiteTask models"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Added PreSiteJob and PreSiteTask models with fields for job info and task tracking. Models include job_no, client_name, site_address, rep, ppa_signed_date, contract_value, client_liaison, status, and tasks array."

  - task: "Automated task generation function"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Created create_presite_tasks() function that generates 24 automated tasks: Planning Phase (DA/Planning Submitted, Approved, WD Complete), Contract Phase (Presented, Signed, Prestart Ready), Prestart Variations (9 sub-tasks), Final Plans (9 sub-tasks including Ready for Handover)."

  - task: "PreSite job CRUD API endpoints"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Implemented POST /presite-jobs (create with auto tasks), GET /presite-jobs (list all), GET /presite-jobs/{job_id} (get single), PUT /presite-jobs/{job_id} (update), DELETE /presite-jobs/{job_id} (delete), PUT /presite-jobs/{job_id}/tasks/{task_id} (update task with auto-progression), GET /presite-jobs/status/presite (get jobs in presite status)."

  - task: "Task auto-progression logic"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "When a task is marked completed, it automatically sets completed_date and activates the next pending task to 'in_progress'. When all tasks are completed, job status automatically changes from 'new_deal_setup' to 'presite'."

frontend:
  - task: "NewDealSetUp page with job creation form"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/NewDealSetUp.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Created NewDealSetUp page with form for job creation. Form includes Job No., Client Name, Site Address, Rep, Client Liaison, PPA Signed Date, and Contract Value. Displays summary of 24 automated tasks that will be created. On submission, creates job and navigates to Presite page."

  - task: "PresitePage for displaying all jobs"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/PresitePage.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Created PresitePage displaying all presite jobs in card grid layout. Shows job_no, client_name, site_address, contract_value, PPA date, task progress bar with percentage, rep and liaison info. Includes filter tabs for All/New Deal Setup/Presite status. Cards are clickable to view details."

  - task: "PresiteJobDetails page with task management"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/PresiteJobDetails.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Created PresiteJobDetails page showing full job details and all tasks organized by category (Planning, Contract, Prestart Variations, Final Plans). Each task shows status icon (completed/in-progress/pending) and action buttons (Start/Complete). Updates trigger auto-progression of tasks."

  - task: "Navigation updates in all pages"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/App.js, AdminDashboard.jsx, ProjectManagement.jsx, CRMPage.jsx, WorkflowAdmin.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Added 'New Deal Set Up' and 'Presite' navigation items to sidebars in all pages. Added routes in App.js for /new-deal-setup, /presite, and /presite/:jobId. Imported Briefcase and FileText icons from lucide-react."

metadata:
  created_by: "main_agent"
  version: "2.0"
  test_sequence: 0
  run_ui: false

test_plan:
  current_focus:
    - "PreSiteJob and PreSiteTask models"
    - "Automated task generation function"
    - "PreSite job CRUD API endpoints"
    - "Task auto-progression logic"
    - "NewDealSetUp page with job creation form"
    - "PresitePage for displaying all jobs"
    - "PresiteJobDetails page with task management"
  stuck_tasks: []
  test_all: true
  test_priority: "high_first"

agent_communication:
  - agent: "main"
    message: "Implemented complete 'New Deal Set Up' and 'Presite' workflow management system. Backend includes new PreSiteJob model with automated task generation (24 tasks across 4 phases), full CRUD endpoints, and auto-progression logic. Frontend includes NewDealSetUp form page, PresitePage for job listing with progress tracking, and PresiteJobDetails for task management. Navigation updated in all sidebar pages. Ready for backend testing first."