import requests
import sys
import json
from datetime import datetime

class ConstructionManagementTester:
    def __init__(self, base_url="https://clicky-homes.preview.emergentagent.com"):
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