import requests
import sys
import json
from datetime import datetime

class ConstructionManagementTester:
    def __init__(self, base_url="https://jobsite-tracker-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tokens = {}  # Store tokens for different user roles
        self.users = {}   # Store user data for different roles
        self.test_data = {}  # Store created test data
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
            self.failed_tests.append({"test": name, "error": details})

    def make_request(self, method, endpoint, data=None, token=None, expected_status=200):
        """Make HTTP request with error handling"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            return success, response.json() if response.content else {}, response.status_code
        except Exception as e:
            return False, {"error": str(e)}, 0

    def test_user_registration(self):
        """Test user registration for all roles"""
        print("\n🔍 Testing User Registration...")
        
        test_users = [
            {"role": "admin", "name": "Admin User", "email": "admin@test.com", "password": "admin123", "company": "Test Construction"},
            {"role": "customer", "name": "John Customer", "email": "customer@test.com", "password": "customer123"},
            {"role": "supervisor", "name": "Site Supervisor", "email": "supervisor@test.com", "password": "supervisor123"},
            {"role": "subcontractor", "name": "Sub Contractor", "email": "subcontractor@test.com", "password": "sub123", "company": "Sub Co"}
        ]

        for user_data in test_users:
            success, response, status = self.make_request('POST', 'auth/register', user_data, expected_status=200)
            if success and 'access_token' in response:
                self.tokens[user_data['role']] = response['access_token']
                self.users[user_data['role']] = response['user']
                self.log_test(f"Register {user_data['role']}", True)
            else:
                self.log_test(f"Register {user_data['role']}", False, f"Status: {status}, Response: {response}")

    def test_user_login(self):
        """Test user login"""
        print("\n🔍 Testing User Login...")
        
        login_data = [
            {"role": "admin", "email": "admin@test.com", "password": "admin123"},
            {"role": "customer", "email": "customer@test.com", "password": "customer123"},
            {"role": "supervisor", "email": "supervisor@test.com", "password": "supervisor123"},
            {"role": "subcontractor", "email": "subcontractor@test.com", "password": "sub123"}
        ]

        for login in login_data:
            success, response, status = self.make_request('POST', 'auth/login', 
                {"email": login["email"], "password": login["password"]}, expected_status=200)
            if success and 'access_token' in response:
                # Update tokens with fresh login tokens
                self.tokens[login['role']] = response['access_token']
                self.users[login['role']] = response['user']
                self.log_test(f"Login {login['role']}", True)
            else:
                self.log_test(f"Login {login['role']}", False, f"Status: {status}, Response: {response}")

    def test_auth_me(self):
        """Test /auth/me endpoint"""
        print("\n🔍 Testing Auth Me...")
        
        for role, token in self.tokens.items():
            success, response, status = self.make_request('GET', 'auth/me', token=token)
            if success and 'email' in response:
                self.log_test(f"Auth me - {role}", True)
            else:
                self.log_test(f"Auth me - {role}", False, f"Status: {status}, Response: {response}")

    def test_dashboard_stats(self):
        """Test dashboard stats for different roles"""
        print("\n🔍 Testing Dashboard Stats...")
        
        for role, token in self.tokens.items():
            success, response, status = self.make_request('GET', 'dashboard/stats', token=token)
            if success:
                self.log_test(f"Dashboard stats - {role}", True)
            else:
                self.log_test(f"Dashboard stats - {role}", False, f"Status: {status}, Response: {response}")

    def test_project_management(self):
        """Test project CRUD operations"""
        print("\n🔍 Testing Project Management...")
        
        # Test create project (admin only)
        if 'admin' in self.tokens and 'customer' in self.users:
            project_data = {
                "name": "Test Construction Project",
                "client_id": self.users['customer']['id'],
                "client_name": self.users['customer']['name'],
                "address": "123 Test Street, Test City",
                "status": "planning",
                "start_date": "2025-02-01",
                "end_date": "2025-12-31",
                "budget": 500000,
                "supervisor_id": self.users.get('supervisor', {}).get('id', ''),
                "supervisor_name": self.users.get('supervisor', {}).get('name', ''),
                "description": "Test project for construction management"
            }
            
            success, response, status = self.make_request('POST', 'projects', project_data, 
                                                        token=self.tokens['admin'], expected_status=200)
            if success and 'id' in response:
                self.test_data['project'] = response
                self.log_test("Create project (admin)", True)
            else:
                self.log_test("Create project (admin)", False, f"Status: {status}, Response: {response}")

        # Test get projects for different roles
        for role, token in self.tokens.items():
            success, response, status = self.make_request('GET', 'projects', token=token)
            if success and isinstance(response, list):
                self.log_test(f"Get projects - {role}", True)
            else:
                self.log_test(f"Get projects - {role}", False, f"Status: {status}, Response: {response}")

        # Test get specific project
        if 'project' in self.test_data:
            project_id = self.test_data['project']['id']
            for role, token in self.tokens.items():
                success, response, status = self.make_request('GET', f'projects/{project_id}', token=token)
                if success and 'id' in response:
                    self.log_test(f"Get project details - {role}", True)
                else:
                    self.log_test(f"Get project details - {role}", False, f"Status: {status}, Response: {response}")

    def test_milestone_management(self):
        """Test milestone CRUD operations"""
        print("\n🔍 Testing Milestone Management...")
        
        if 'project' not in self.test_data or 'admin' not in self.tokens:
            print("⚠️ Skipping milestone tests - no project or admin token")
            return

        project_id = self.test_data['project']['id']
        
        # Create milestone (admin/supervisor only)
        milestone_data = {
            "project_id": project_id,
            "name": "Foundation Complete",
            "due_date": "2025-03-15",
            "status": "pending",
            "notes": "Foundation work including excavation and concrete pour"
        }
        
        success, response, status = self.make_request('POST', 'milestones', milestone_data, 
                                                    token=self.tokens['admin'], expected_status=200)
        if success and 'id' in response:
            self.test_data['milestone'] = response
            self.log_test("Create milestone", True)
        else:
            self.log_test("Create milestone", False, f"Status: {status}, Response: {response}")

        # Get milestones
        success, response, status = self.make_request('GET', f'milestones/{project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list):
            self.log_test("Get milestones", True)
        else:
            self.log_test("Get milestones", False, f"Status: {status}, Response: {response}")

    def test_document_management(self):
        """Test document upload and retrieval"""
        print("\n🔍 Testing Document Management...")
        
        if 'project' not in self.test_data:
            print("⚠️ Skipping document tests - no project")
            return

        project_id = self.test_data['project']['id']
        
        # Upload document
        doc_data = {
            "project_id": project_id,
            "name": "Test Blueprint",
            "type": "plan",
            "content": "data:text/plain;base64,VGVzdCBkb2N1bWVudCBjb250ZW50",
            "uploaded_by_name": "Test User"
        }
        
        for role, token in self.tokens.items():
            success, response, status = self.make_request('POST', 'documents', doc_data, 
                                                        token=token, expected_status=200)
            if success and 'id' in response:
                if role == 'admin':
                    self.test_data['document'] = response
                self.log_test(f"Upload document - {role}", True)
            else:
                self.log_test(f"Upload document - {role}", False, f"Status: {status}, Response: {response}")

        # Get documents
        success, response, status = self.make_request('GET', f'documents/{project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list):
            self.log_test("Get documents", True)
        else:
            self.log_test("Get documents", False, f"Status: {status}, Response: {response}")

    def test_inspection_management(self):
        """Test inspection CRUD operations"""
        print("\n🔍 Testing Inspection Management...")
        
        if 'project' not in self.test_data:
            print("⚠️ Skipping inspection tests - no project")
            return

        project_id = self.test_data['project']['id']
        
        # Create inspection (admin/supervisor only)
        inspection_data = {
            "project_id": project_id,
            "inspector_name": "Test Inspector",
            "date": "2025-01-15",
            "status": "passed",
            "notes": "Foundation inspection completed successfully",
            "photos": []
        }
        
        for role in ['admin', 'supervisor']:
            if role in self.tokens:
                success, response, status = self.make_request('POST', 'inspections', inspection_data, 
                                                            token=self.tokens[role], expected_status=200)
                if success and 'id' in response:
                    if role == 'admin':
                        self.test_data['inspection'] = response
                    self.log_test(f"Create inspection - {role}", True)
                else:
                    self.log_test(f"Create inspection - {role}", False, f"Status: {status}, Response: {response}")

        # Test customer cannot create inspection
        if 'customer' in self.tokens:
            success, response, status = self.make_request('POST', 'inspections', inspection_data, 
                                                        token=self.tokens['customer'], expected_status=403)
            if status == 403:
                self.log_test("Create inspection - customer (should fail)", True)
            else:
                self.log_test("Create inspection - customer (should fail)", False, f"Expected 403, got {status}")

        # Get inspections
        success, response, status = self.make_request('GET', f'inspections/{project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list):
            self.log_test("Get inspections", True)
        else:
            self.log_test("Get inspections", False, f"Status: {status}, Response: {response}")

    def test_lead_management(self):
        """Test CRM lead management"""
        print("\n🔍 Testing Lead Management...")
        
        if 'admin' not in self.tokens:
            print("⚠️ Skipping lead tests - no admin token")
            return

        # Create lead (admin only)
        lead_data = {
            "name": "Potential Customer",
            "email": "potential@test.com",
            "phone": "+1234567890",
            "status": "new",
            "source": "Website",
            "notes": "Interested in custom home construction",
            "budget": 750000
        }
        
        success, response, status = self.make_request('POST', 'leads', lead_data, 
                                                    token=self.tokens['admin'], expected_status=200)
        if success and 'id' in response:
            self.test_data['lead'] = response
            self.log_test("Create lead", True)
        else:
            self.log_test("Create lead", False, f"Status: {status}, Response: {response}")

        # Test non-admin cannot create lead
        if 'customer' in self.tokens:
            success, response, status = self.make_request('POST', 'leads', lead_data, 
                                                        token=self.tokens['customer'], expected_status=403)
            if status == 403:
                self.log_test("Create lead - customer (should fail)", True)
            else:
                self.log_test("Create lead - customer (should fail)", False, f"Expected 403, got {status}")

        # Get leads
        success, response, status = self.make_request('GET', 'leads', token=self.tokens['admin'])
        if success and isinstance(response, list):
            self.log_test("Get leads", True)
        else:
            self.log_test("Get leads", False, f"Status: {status}, Response: {response}")

        # Update lead status
        if 'lead' in self.test_data:
            lead_id = self.test_data['lead']['id']
            success, response, status = self.make_request('PUT', f'leads/{lead_id}', 
                                                        {"status": "contacted"}, token=self.tokens['admin'])
            if success:
                self.log_test("Update lead status", True)
            else:
                self.log_test("Update lead status", False, f"Status: {status}, Response: {response}")

    def test_selection_management(self):
        """Test customer selections"""
        print("\n🔍 Testing Selection Management...")
        
        if 'project' not in self.test_data or 'customer' not in self.tokens:
            print("⚠️ Skipping selection tests - no project or customer token")
            return

        project_id = self.test_data['project']['id']
        
        # Create selection
        selection_data = {
            "project_id": project_id,
            "category": "flooring",
            "item": "Hardwood Oak Flooring",
            "status": "pending",
            "notes": "Prefer natural finish"
        }
        
        success, response, status = self.make_request('POST', 'selections', selection_data, 
                                                    token=self.tokens['customer'], expected_status=200)
        if success and 'id' in response:
            self.test_data['selection'] = response
            self.log_test("Create selection", True)
        else:
            self.log_test("Create selection", False, f"Status: {status}, Response: {response}")

        # Get selections
        success, response, status = self.make_request('GET', f'selections/{project_id}', 
                                                    token=self.tokens['customer'])
        if success and isinstance(response, list):
            self.log_test("Get selections", True)
        else:
            self.log_test("Get selections", False, f"Status: {status}, Response: {response}")

    def test_variation_management(self):
        """Test variation requests"""
        print("\n🔍 Testing Variation Management...")
        
        if 'project' not in self.test_data:
            print("⚠️ Skipping variation tests - no project")
            return

        project_id = self.test_data['project']['id']
        
        # Create variation
        variation_data = {
            "project_id": project_id,
            "description": "Add additional bathroom on second floor",
            "cost": 25000,
            "status": "pending"
        }
        
        for role, token in self.tokens.items():
            success, response, status = self.make_request('POST', 'variations', variation_data, 
                                                        token=token, expected_status=200)
            if success and 'id' in response:
                if role == 'customer':
                    self.test_data['variation'] = response
                self.log_test(f"Create variation - {role}", True)
            else:
                self.log_test(f"Create variation - {role}", False, f"Status: {status}, Response: {response}")

        # Get variations
        success, response, status = self.make_request('GET', f'variations/{project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list):
            self.log_test("Get variations", True)
        else:
            self.log_test("Get variations", False, f"Status: {status}, Response: {response}")

        # Update variation (admin only)
        if 'variation' in self.test_data and 'admin' in self.tokens:
            variation_id = self.test_data['variation']['id']
            success, response, status = self.make_request('PUT', f'variations/{variation_id}', 
                                                        {"status": "approved", "approved_by": "Admin User"}, 
                                                        token=self.tokens['admin'])
            if success:
                self.log_test("Update variation - admin", True)
            else:
                self.log_test("Update variation - admin", False, f"Status: {status}, Response: {response}")

    def test_users_endpoint(self):
        """Test users endpoint (admin only)"""
        print("\n🔍 Testing Users Endpoint...")
        
        if 'admin' not in self.tokens:
            print("⚠️ Skipping users test - no admin token")
            return

        # Get users (admin only)
        success, response, status = self.make_request('GET', 'users', token=self.tokens['admin'])
        if success and isinstance(response, list):
            self.log_test("Get users - admin", True)
        else:
            self.log_test("Get users - admin", False, f"Status: {status}, Response: {response}")

        # Test non-admin cannot access users
        if 'customer' in self.tokens:
            success, response, status = self.make_request('GET', 'users', token=self.tokens['customer'], expected_status=403)
            if status == 403:
                self.log_test("Get users - customer (should fail)", True)
            else:
                self.log_test("Get users - customer (should fail)", False, f"Expected 403, got {status}")

    def test_presite_job_management(self):
        """Test PreSite Job Management API endpoints comprehensively"""
        print("\n🔍 Testing PreSite Job Management...")
        
        if 'admin' not in self.tokens:
            print("⚠️ Skipping PreSite job tests - no admin token")
            return

        # Test 1: Create PreSite Job with all required fields
        print("  📝 Testing PreSite Job Creation...")
        job_data = {
            "job_no": "PSJ-2025-001",
            "client_name": "Acme Construction Ltd",
            "site_address": "123 Builder Street, Construction City, NSW 2000",
            "rep": "Sarah Johnson",
            "ppa_signed_date": "2025-01-15",
            "contract_value": 850000.00,
            "client_liaison": "Michael Chen"
        }
        
        success, response, status = self.make_request('POST', 'presite-jobs', job_data, 
                                                    token=self.tokens['admin'], expected_status=200)
        if success and 'id' in response:
            self.test_data['presite_job'] = response
            self.log_test("Create PreSite job with all fields", True)
            
            # Verify 24 automated tasks are created
            if 'tasks' in response and len(response['tasks']) == 24:
                self.log_test("Automated task generation (24 tasks)", True)
                
                # Verify task organization by categories
                planning_tasks = [t for t in response['tasks'] if t['category'] == 'planning']
                contract_tasks = [t for t in response['tasks'] if t['category'] == 'contract']
                prestart_var_tasks = [t for t in response['tasks'] if t['category'] == 'prestart_variations']
                final_plans_tasks = [t for t in response['tasks'] if t['category'] == 'final_plans']
                
                if len(planning_tasks) == 3:
                    self.log_test("Planning phase tasks (3 tasks)", True)
                else:
                    self.log_test("Planning phase tasks (3 tasks)", False, f"Expected 3, got {len(planning_tasks)}")
                
                if len(contract_tasks) == 3:
                    self.log_test("Contract phase tasks (3 tasks)", True)
                else:
                    self.log_test("Contract phase tasks (3 tasks)", False, f"Expected 3, got {len(contract_tasks)}")
                
                if len(prestart_var_tasks) == 9:
                    self.log_test("Prestart Variations tasks (9 tasks)", True)
                else:
                    self.log_test("Prestart Variations tasks (9 tasks)", False, f"Expected 9, got {len(prestart_var_tasks)}")
                
                if len(final_plans_tasks) == 9:
                    self.log_test("Final Plans tasks (9 tasks)", True)
                else:
                    self.log_test("Final Plans tasks (9 tasks)", False, f"Expected 9, got {len(final_plans_tasks)}")
                
                # Verify initial job status
                if response.get('status') == 'new_deal_setup':
                    self.log_test("Initial job status (new_deal_setup)", True)
                else:
                    self.log_test("Initial job status (new_deal_setup)", False, f"Expected 'new_deal_setup', got '{response.get('status')}'")
                    
            else:
                self.log_test("Automated task generation (24 tasks)", False, f"Expected 24 tasks, got {len(response.get('tasks', []))}")
        else:
            self.log_test("Create PreSite job with all fields", False, f"Status: {status}, Response: {response}")

        # Test 2: Create job with minimal required fields only
        minimal_job_data = {
            "job_no": "PSJ-2025-002",
            "client_name": "Minimal Client Corp",
            "site_address": "456 Simple Street, Basic City",
            "rep": "John Smith"
        }
        
        success, response, status = self.make_request('POST', 'presite-jobs', minimal_job_data, 
                                                    token=self.tokens['admin'], expected_status=200)
        if success and 'id' in response:
            self.test_data['minimal_presite_job'] = response
            self.log_test("Create PreSite job with minimal fields", True)
        else:
            self.log_test("Create PreSite job with minimal fields", False, f"Status: {status}, Response: {response}")

        # Test 3: Duplicate job_no prevention
        duplicate_job_data = {
            "job_no": "PSJ-2025-001",  # Same as first job
            "client_name": "Duplicate Client",
            "site_address": "789 Duplicate Street",
            "rep": "Jane Doe"
        }
        
        success, response, status = self.make_request('POST', 'presite-jobs', duplicate_job_data, 
                                                    token=self.tokens['admin'], expected_status=400)
        if status == 400:
            self.log_test("Duplicate job_no prevention", True)
        else:
            self.log_test("Duplicate job_no prevention", False, f"Expected 400, got {status}")

        # Test 4: Get all PreSite jobs
        print("  📋 Testing PreSite Job Retrieval...")
        success, response, status = self.make_request('GET', 'presite-jobs', token=self.tokens['admin'])
        if success and isinstance(response, list) and len(response) >= 2:
            self.log_test("Get all PreSite jobs", True)
        else:
            self.log_test("Get all PreSite jobs", False, f"Status: {status}, Expected list with >=2 jobs, got: {type(response)} with {len(response) if isinstance(response, list) else 'N/A'} items")

        # Test 5: Get specific PreSite job by ID
        if 'presite_job' in self.test_data:
            job_id = self.test_data['presite_job']['id']
            success, response, status = self.make_request('GET', f'presite-jobs/{job_id}', token=self.tokens['admin'])
            if success and response.get('id') == job_id:
                self.log_test("Get specific PreSite job by ID", True)
                
                # Verify all fields are returned correctly
                expected_fields = ['id', 'job_no', 'client_name', 'site_address', 'rep', 'status', 'tasks', 'created_at', 'updated_at']
                missing_fields = [field for field in expected_fields if field not in response]
                if not missing_fields:
                    self.log_test("All required fields returned", True)
                else:
                    self.log_test("All required fields returned", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Get specific PreSite job by ID", False, f"Status: {status}, Response: {response}")

        # Test 6: Test 404 for non-existent job
        fake_job_id = "non-existent-job-id-12345"
        success, response, status = self.make_request('GET', f'presite-jobs/{fake_job_id}', 
                                                    token=self.tokens['admin'], expected_status=404)
        if status == 404:
            self.log_test("404 for non-existent job", True)
        else:
            self.log_test("404 for non-existent job", False, f"Expected 404, got {status}")

        # Test 7: Update PreSite job
        print("  ✏️ Testing PreSite Job Updates...")
        if 'presite_job' in self.test_data:
            job_id = self.test_data['presite_job']['id']
            update_data = {
                "contract_value": 950000.00,
                "client_liaison": "Updated Liaison Name"
            }
            
            success, response, status = self.make_request('PUT', f'presite-jobs/{job_id}', update_data, 
                                                        token=self.tokens['admin'], expected_status=200)
            if success and response.get('contract_value') == 950000.00:
                self.log_test("Update PreSite job fields", True)
                
                # Verify updated_at timestamp changes
                original_updated_at = self.test_data['presite_job'].get('updated_at')
                new_updated_at = response.get('updated_at')
                if new_updated_at != original_updated_at:
                    self.log_test("Updated_at timestamp changes", True)
                else:
                    self.log_test("Updated_at timestamp changes", False, "Timestamp did not change")
            else:
                self.log_test("Update PreSite job fields", False, f"Status: {status}, Response: {response}")

        # Test 8: Task Auto-Progression
        print("  🔄 Testing Task Auto-Progression...")
        if 'presite_job' in self.test_data:
            job_id = self.test_data['presite_job']['id']
            
            # Get the first task
            success, job_response, status = self.make_request('GET', f'presite-jobs/{job_id}', token=self.tokens['admin'])
            if success and 'tasks' in job_response:
                tasks = job_response['tasks']
                first_task = tasks[0]
                first_task_id = first_task['id']
                
                # Mark first task as 'in_progress'
                task_update = {"status": "in_progress"}
                success, response, status = self.make_request('PUT', f'presite-jobs/{job_id}/tasks/{first_task_id}', 
                                                            task_update, token=self.tokens['admin'])
                if success:
                    self.log_test("Mark first task as in_progress", True)
                else:
                    self.log_test("Mark first task as in_progress", False, f"Status: {status}, Response: {response}")
                
                # Mark first task as 'completed' and verify second task auto-activates
                task_update = {"status": "completed"}
                success, response, status = self.make_request('PUT', f'presite-jobs/{job_id}/tasks/{first_task_id}', 
                                                            task_update, token=self.tokens['admin'])
                if success:
                    self.log_test("Mark first task as completed", True)
                    
                    # Verify completed_date is set
                    updated_tasks = response.get('tasks', [])
                    if updated_tasks:
                        completed_task = next((t for t in updated_tasks if t['id'] == first_task_id), None)
                        if completed_task and completed_task.get('completed_date'):
                            self.log_test("Completed_date set on task completion", True)
                        else:
                            self.log_test("Completed_date set on task completion", False, "No completed_date found")
                        
                        # Verify second task auto-activates to 'in_progress'
                        if len(updated_tasks) > 1:
                            second_task = updated_tasks[1]
                            if second_task.get('status') == 'in_progress':
                                self.log_test("Second task auto-activates to in_progress", True)
                            else:
                                self.log_test("Second task auto-activates to in_progress", False, f"Second task status: {second_task.get('status')}")
                        else:
                            self.log_test("Second task auto-activates to in_progress", False, "No second task found")
                else:
                    self.log_test("Mark first task as completed", False, f"Status: {status}, Response: {response}")

        # Test 9: Complete several tasks in sequence
        print("  🔄 Testing Sequential Task Completion...")
        if 'presite_job' in self.test_data:
            job_id = self.test_data['presite_job']['id']
            
            # Complete tasks 2-5 in sequence
            for task_sequence in range(2, 6):  # Complete tasks 2, 3, 4, 5
                # Get current job state
                success, job_response, status = self.make_request('GET', f'presite-jobs/{job_id}', token=self.tokens['admin'])
                if success and 'tasks' in job_response:
                    tasks = job_response['tasks']
                    current_task = next((t for t in tasks if t['sequence'] == task_sequence), None)
                    
                    if current_task:
                        task_id = current_task['id']
                        task_update = {"status": "completed"}
                        success, response, status = self.make_request('PUT', f'presite-jobs/{job_id}/tasks/{task_id}', 
                                                                    task_update, token=self.tokens['admin'])
                        if success:
                            self.log_test(f"Complete task {task_sequence} in sequence", True)
                        else:
                            self.log_test(f"Complete task {task_sequence} in sequence", False, f"Status: {status}")
                            break
                    else:
                        self.log_test(f"Complete task {task_sequence} in sequence", False, f"Task {task_sequence} not found")
                        break

        # Test 10: Complete all 24 tasks and verify job status changes to 'presite'
        print("  🏁 Testing Complete Workflow (All 24 Tasks)...")
        if 'minimal_presite_job' in self.test_data:
            job_id = self.test_data['minimal_presite_job']['id']
            
            # Complete all 24 tasks
            all_completed = True
            for task_sequence in range(1, 25):  # Tasks 1-24
                # Get current job state
                success, job_response, status = self.make_request('GET', f'presite-jobs/{job_id}', token=self.tokens['admin'])
                if success and 'tasks' in job_response:
                    tasks = job_response['tasks']
                    current_task = next((t for t in tasks if t['sequence'] == task_sequence), None)
                    
                    if current_task and current_task.get('status') != 'completed':
                        task_id = current_task['id']
                        task_update = {"status": "completed"}
                        success, response, status = self.make_request('PUT', f'presite-jobs/{job_id}/tasks/{task_id}', 
                                                                    task_update, token=self.tokens['admin'])
                        if not success:
                            all_completed = False
                            self.log_test(f"Complete all tasks - failed at task {task_sequence}", False, f"Status: {status}")
                            break
                else:
                    all_completed = False
                    self.log_test("Complete all tasks - failed to get job state", False, f"Status: {status}")
                    break
            
            if all_completed:
                # Verify job status changed to 'presite'
                success, job_response, status = self.make_request('GET', f'presite-jobs/{job_id}', token=self.tokens['admin'])
                if success and job_response.get('status') == 'presite':
                    self.log_test("Job status changes to 'presite' after all tasks completed", True)
                else:
                    self.log_test("Job status changes to 'presite' after all tasks completed", False, f"Status: {job_response.get('status') if success else 'Failed to get job'}")

        # Test 11: Presite Status Filter
        print("  🔍 Testing Presite Status Filter...")
        success, response, status = self.make_request('GET', 'presite-jobs/status/presite', token=self.tokens['admin'])
        if success and isinstance(response, list):
            self.log_test("Get jobs with presite status", True)
            
            # Verify only presite status jobs are returned
            non_presite_jobs = [job for job in response if job.get('status') != 'presite']
            if not non_presite_jobs:
                self.log_test("Only presite status jobs returned", True)
            else:
                self.log_test("Only presite status jobs returned", False, f"Found {len(non_presite_jobs)} non-presite jobs")
        else:
            self.log_test("Get jobs with presite status", False, f"Status: {status}, Response: {response}")

        # Test 12: Job Deletion
        print("  🗑️ Testing Job Deletion...")
        if 'presite_job' in self.test_data:
            job_id = self.test_data['presite_job']['id']
            
            success, response, status = self.make_request('DELETE', f'presite-jobs/{job_id}', 
                                                        token=self.tokens['admin'], expected_status=200)
            if success and response.get('success') == True:
                self.log_test("Delete PreSite job", True)
                
                # Verify 404 on subsequent access
                success, response, status = self.make_request('GET', f'presite-jobs/{job_id}', 
                                                            token=self.tokens['admin'], expected_status=404)
                if status == 404:
                    self.log_test("404 on accessing deleted job", True)
                else:
                    self.log_test("404 on accessing deleted job", False, f"Expected 404, got {status}")
            else:
                self.log_test("Delete PreSite job", False, f"Status: {status}, Response: {response}")

        print("  ✅ PreSite Job Management testing completed")

    def test_delete_project_functionality(self):
        """Test delete project functionality with comprehensive cascading deletion"""
        print("\n🔍 Testing Delete Project Functionality...")
        
        if 'admin' not in self.tokens:
            print("⚠️ Skipping delete project tests - no admin token")
            return

        # First, create a comprehensive test project with all associated data
        print("  📝 Setting up test project with associated data...")
        
        # Create a test project for deletion
        project_data = {
            "name": "Test Project for Deletion",
            "client_id": self.users['customer']['id'] if 'customer' in self.users else "test-client-id",
            "client_name": "Test Client for Deletion",
            "address": "456 Delete Street, Test City",
            "status": "in_progress",
            "start_date": "2025-01-01",
            "end_date": "2025-06-30",
            "budget": 300000,
            "supervisor_id": self.users.get('supervisor', {}).get('id', ''),
            "supervisor_name": self.users.get('supervisor', {}).get('name', ''),
            "description": "Test project specifically for deletion testing"
        }
        
        success, project_response, status = self.make_request('POST', 'projects', project_data, 
                                                            token=self.tokens['admin'], expected_status=200)
        if not success or 'id' not in project_response:
            self.log_test("Setup test project for deletion", False, f"Status: {status}, Response: {project_response}")
            return
        
        test_project_id = project_response['id']
        self.log_test("Setup test project for deletion", True)

        # Create associated data for comprehensive deletion testing
        associated_data_created = 0

        # Create milestone
        milestone_data = {
            "project_id": test_project_id,
            "name": "Test Milestone for Deletion",
            "due_date": "2025-03-01",
            "status": "pending",
            "notes": "Test milestone to be deleted"
        }
        success, milestone_response, _ = self.make_request('POST', 'milestones', milestone_data, 
                                                        token=self.tokens['admin'], expected_status=200)
        if success:
            associated_data_created += 1

        # Create document
        doc_data = {
            "project_id": test_project_id,
            "name": "Test Document for Deletion",
            "type": "plan",
            "content": "data:text/plain;base64,VGVzdCBkb2N1bWVudCBmb3IgZGVsZXRpb24=",
            "uploaded_by_name": "Test User"
        }
        success, doc_response, _ = self.make_request('POST', 'documents', doc_data, 
                                                   token=self.tokens['admin'], expected_status=200)
        if success:
            associated_data_created += 1

        # Create inspection
        inspection_data = {
            "project_id": test_project_id,
            "inspector_name": "Test Inspector for Deletion",
            "date": "2025-01-20",
            "status": "pending_review",
            "notes": "Test inspection to be deleted",
            "photos": []
        }
        success, inspection_response, _ = self.make_request('POST', 'inspections', inspection_data, 
                                                          token=self.tokens['admin'], expected_status=200)
        if success:
            associated_data_created += 1

        # Create selection
        selection_data = {
            "project_id": test_project_id,
            "category": "fixtures",
            "item": "Test Fixture for Deletion",
            "status": "pending",
            "notes": "Test selection to be deleted"
        }
        success, selection_response, _ = self.make_request('POST', 'selections', selection_data, 
                                                         token=self.tokens['customer'] if 'customer' in self.tokens else self.tokens['admin'], 
                                                         expected_status=200)
        if success:
            associated_data_created += 1

        # Create variation
        variation_data = {
            "project_id": test_project_id,
            "description": "Test variation for deletion",
            "cost": 5000,
            "status": "pending"
        }
        success, variation_response, _ = self.make_request('POST', 'variations', variation_data, 
                                                         token=self.tokens['admin'], expected_status=200)
        if success:
            associated_data_created += 1

        # Create lead and associated lead data
        lead_data = {
            "name": "Test Lead for Deletion",
            "email": "testlead@deletion.com",
            "phone": "+1234567890",
            "status": "new",
            "source": "Test",
            "notes": "Test lead for deletion testing",
            "budget": 100000
        }
        success, lead_response, _ = self.make_request('POST', 'leads', lead_data, 
                                                    token=self.tokens['admin'], expected_status=200)
        lead_id = None
        if success and 'id' in lead_response:
            lead_id = lead_response['id']
            associated_data_created += 1

            # Create tasks with lead_id to establish the connection
            # Start task workflow to create tasks with lead_id
            success, task_response, _ = self.make_request('POST', f'tasks/start-workflow?project_id={test_project_id}&lead_id={lead_id}&sales_consultant_id={self.users["admin"]["id"]}', 
                                                        {}, token=self.tokens['admin'], expected_status=200)
            if success:
                associated_data_created += 1

            # Create lead documents, photos, notes if lead was created successfully
            if lead_id:
                # Lead document
                lead_doc_data = {
                    "lead_id": lead_id,
                    "name": "Test Lead Document",
                    "type": "contract",
                    "content": "data:text/plain;base64,VGVzdCBsZWFkIGRvY3VtZW50",
                    "uploaded_by_name": "Test User"
                }
                success, _, _ = self.make_request('POST', 'leads/documents', lead_doc_data, 
                                                token=self.tokens['admin'], expected_status=200)
                if success:
                    associated_data_created += 1

                # Lead photo
                lead_photo_data = {
                    "lead_id": lead_id,
                    "caption": "Test Lead Photo",
                    "content": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/8A==",
                    "uploaded_by_name": "Test User"
                }
                success, _, _ = self.make_request('POST', 'leads/photos', lead_photo_data, 
                                                token=self.tokens['admin'], expected_status=200)
                if success:
                    associated_data_created += 1

                # Lead note
                lead_note_data = {
                    "lead_id": lead_id,
                    "content": "Test lead note for deletion",
                    "created_by_name": "Test User"
                }
                success, _, _ = self.make_request('POST', 'leads/notes', lead_note_data, 
                                                token=self.tokens['admin'], expected_status=200)
                if success:
                    associated_data_created += 1

        print(f"  ✅ Created {associated_data_created} associated data items")

        # Now test the actual delete functionality

        # 1. Test admin role check - admin should succeed
        print("  🔐 Testing admin role authorization...")
        success, response, status = self.make_request('DELETE', f'projects/{test_project_id}', 
                                                    token=self.tokens['admin'], expected_status=200)
        if success and response.get('success') == True:
            self.log_test("Delete project - admin authorization", True)
            
            # Verify success message
            if 'message' in response and 'deleted successfully' in response['message']:
                self.log_test("Delete project - success message format", True)
            else:
                self.log_test("Delete project - success message format", False, f"Unexpected message: {response.get('message', 'No message')}")
        else:
            self.log_test("Delete project - admin authorization", False, f"Status: {status}, Response: {response}")
            return  # If delete failed, skip cascading tests

        # 2. Verify project is actually deleted
        print("  🔍 Verifying project deletion...")
        success, response, status = self.make_request('GET', f'projects/{test_project_id}', 
                                                    token=self.tokens['admin'], expected_status=404)
        if status == 404:
            self.log_test("Verify project deleted", True)
        else:
            self.log_test("Verify project deleted", False, f"Expected 404, got {status}")

        # 3. Verify cascading deletion by checking associated data
        print("  🗑️ Verifying cascading deletion...")
        
        # Check milestones deleted
        success, response, status = self.make_request('GET', f'milestones/{test_project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list) and len(response) == 0:
            self.log_test("Cascading deletion - milestones", True)
        else:
            self.log_test("Cascading deletion - milestones", False, f"Milestones still exist: {len(response) if isinstance(response, list) else 'Error'}")

        # Check documents deleted
        success, response, status = self.make_request('GET', f'documents/{test_project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list) and len(response) == 0:
            self.log_test("Cascading deletion - documents", True)
        else:
            self.log_test("Cascading deletion - documents", False, f"Documents still exist: {len(response) if isinstance(response, list) else 'Error'}")

        # Check inspections deleted
        success, response, status = self.make_request('GET', f'inspections/{test_project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list) and len(response) == 0:
            self.log_test("Cascading deletion - inspections", True)
        else:
            self.log_test("Cascading deletion - inspections", False, f"Inspections still exist: {len(response) if isinstance(response, list) else 'Error'}")

        # Check selections deleted
        success, response, status = self.make_request('GET', f'selections/{test_project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list) and len(response) == 0:
            self.log_test("Cascading deletion - selections", True)
        else:
            self.log_test("Cascading deletion - selections", False, f"Selections still exist: {len(response) if isinstance(response, list) else 'Error'}")

        # Check variations deleted
        success, response, status = self.make_request('GET', f'variations/{test_project_id}', 
                                                    token=self.tokens['admin'])
        if success and isinstance(response, list) and len(response) == 0:
            self.log_test("Cascading deletion - variations", True)
        else:
            self.log_test("Cascading deletion - variations", False, f"Variations still exist: {len(response) if isinstance(response, list) else 'Error'}")

        # Verify lead documents, photos, notes deleted (if lead was created)
        if lead_id:
            success, response, status = self.make_request('GET', f'leads/{lead_id}/documents', 
                                                        token=self.tokens['admin'])
            if success and isinstance(response, list) and len(response) == 0:
                self.log_test("Cascading deletion - lead documents", True)
            else:
                self.log_test("Cascading deletion - lead documents", False, f"Lead documents still exist: {len(response) if isinstance(response, list) else 'Error'}")

            success, response, status = self.make_request('GET', f'leads/{lead_id}/photos', 
                                                        token=self.tokens['admin'])
            if success and isinstance(response, list) and len(response) == 0:
                self.log_test("Cascading deletion - lead photos", True)
            else:
                self.log_test("Cascading deletion - lead photos", False, f"Lead photos still exist: {len(response) if isinstance(response, list) else 'Error'}")

            success, response, status = self.make_request('GET', f'leads/{lead_id}/notes', 
                                                        token=self.tokens['admin'])
            if success and isinstance(response, list) and len(response) == 0:
                self.log_test("Cascading deletion - lead notes", True)
            else:
                self.log_test("Cascading deletion - lead notes", False, f"Lead notes still exist: {len(response) if isinstance(response, list) else 'Error'}")

        # Now test error conditions and authorization
        print("  🚫 Testing error conditions...")

        # 4. Test non-admin user cannot delete (using customer if available)
        if 'customer' in self.tokens:
            # Create another test project for non-admin test
            test_project_data = {
                "name": "Test Project for Non-Admin Delete",
                "client_id": self.users['customer']['id'],
                "client_name": "Test Client",
                "address": "789 Test Street",
                "status": "planning",
                "budget": 100000
            }
            success, project_response, _ = self.make_request('POST', 'projects', test_project_data, 
                                                          token=self.tokens['admin'], expected_status=200)
            if success and 'id' in project_response:
                non_admin_project_id = project_response['id']
                
                success, response, status = self.make_request('DELETE', f'projects/{non_admin_project_id}', 
                                                            token=self.tokens['customer'], expected_status=403)
                if status == 403:
                    self.log_test("Delete project - non-admin forbidden", True)
                else:
                    self.log_test("Delete project - non-admin forbidden", False, f"Expected 403, got {status}")
                
                # Clean up the test project
                self.make_request('DELETE', f'projects/{non_admin_project_id}', 
                                token=self.tokens['admin'], expected_status=200)

        # 5. Test invalid token
        print("  🔑 Testing invalid token...")
        # Create another test project for invalid token test
        test_project_data = {
            "name": "Test Project for Invalid Token",
            "client_id": "test-client",
            "client_name": "Test Client",
            "address": "999 Test Street",
            "status": "planning",
            "budget": 50000
        }
        success, project_response, _ = self.make_request('POST', 'projects', test_project_data, 
                                                      token=self.tokens['admin'], expected_status=200)
        if success and 'id' in project_response:
            invalid_token_project_id = project_response['id']
            
            success, response, status = self.make_request('DELETE', f'projects/{invalid_token_project_id}', 
                                                        token='invalid-token-12345', expected_status=401)
            if status == 401:
                self.log_test("Delete project - invalid token", True)
            else:
                self.log_test("Delete project - invalid token", False, f"Expected 401, got {status}")
            
            # Clean up
            self.make_request('DELETE', f'projects/{invalid_token_project_id}', 
                            token=self.tokens['admin'], expected_status=200)

        # 6. Test deleting non-existent project
        print("  🔍 Testing non-existent project...")
        fake_project_id = "non-existent-project-id-12345"
        success, response, status = self.make_request('DELETE', f'projects/{fake_project_id}', 
                                                    token=self.tokens['admin'], expected_status=404)
        if status == 404:
            self.log_test("Delete project - non-existent project", True)
        else:
            self.log_test("Delete project - non-existent project", False, f"Expected 404, got {status}")

        # 7. Test invalid project ID format
        print("  📝 Testing invalid project ID format...")
        invalid_project_id = "invalid/project/id"
        success, response, status = self.make_request('DELETE', f'projects/{invalid_project_id}', 
                                                    token=self.tokens['admin'], expected_status=404)
        # Note: This might return 404 or 400 depending on how the server handles invalid IDs
        if status in [400, 404]:
            self.log_test("Delete project - invalid project ID format", True)
        else:
            self.log_test("Delete project - invalid project ID format", False, f"Expected 400 or 404, got {status}")

        print("  ✅ Delete project functionality testing completed")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Construction Management Backend API Tests")
        print(f"🌐 Testing against: {self.base_url}")
        
        # Authentication tests
        self.test_user_registration()
        self.test_user_login()
        self.test_auth_me()
        
        # Core functionality tests
        self.test_dashboard_stats()
        self.test_project_management()
        self.test_milestone_management()
        self.test_document_management()
        self.test_inspection_management()
        self.test_lead_management()
        self.test_selection_management()
        self.test_variation_management()
        self.test_users_endpoint()
        
        # Delete functionality tests
        self.test_delete_project_functionality()
        
        # Print summary
        print(f"\n📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for failed in self.failed_tests:
                print(f"  - {failed['test']}: {failed['error']}")
        
        return self.tests_passed, self.tests_run, self.failed_tests

def main():
    tester = ConstructionManagementTester()
    passed, total, failed = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if passed == total else 1

if __name__ == "__main__":
    sys.exit(main())