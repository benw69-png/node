#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class DeleteProjectTester:
    def __init__(self, base_url="https://jobsite-tracker-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tokens = {}
        self.users = {}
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

    def setup_users(self):
        """Login existing users"""
        print("🔑 Setting up user authentication...")
        
        login_data = [
            {"role": "admin", "email": "admin@test.com", "password": "admin123"},
            {"role": "customer", "email": "customer@test.com", "password": "customer123"},
            {"role": "supervisor", "email": "supervisor@test.com", "password": "supervisor123"},
            {"role": "staff", "email": "user@test.com", "password": "user123"}
        ]

        for login in login_data:
            success, response, status = self.make_request('POST', 'auth/login', 
                {"email": login["email"], "password": login["password"]}, expected_status=200)
            if success and 'access_token' in response:
                self.tokens[login['role']] = response['access_token']
                self.users[login['role']] = response['user']
                print(f"  ✅ Logged in as {login['role']}")
            else:
                print(f"  ❌ Failed to login as {login['role']}: {status}")

    def test_delete_project_comprehensive(self):
        """Comprehensive test of delete project functionality"""
        print("\n🗑️ COMPREHENSIVE DELETE PROJECT FUNCTIONALITY TEST")
        print("=" * 60)
        
        if 'admin' not in self.tokens:
            print("❌ Cannot run tests - no admin token available")
            return

        # Test 1: Create test project with comprehensive associated data
        print("\n1️⃣ SETUP: Creating test project with associated data...")
        
        project_data = {
            "name": "Comprehensive Delete Test Project",
            "client_id": self.users.get('customer', {}).get('id', 'test-client'),
            "client_name": "Delete Test Client",
            "address": "123 Delete Test Avenue, Test City",
            "status": "in_progress",
            "start_date": "2025-01-01",
            "end_date": "2025-12-31",
            "budget": 500000,
            "supervisor_id": self.users.get('supervisor', {}).get('id', ''),
            "supervisor_name": self.users.get('supervisor', {}).get('name', ''),
            "description": "Comprehensive test project for delete functionality"
        }
        
        success, project_response, status = self.make_request('POST', 'projects', project_data, 
                                                            token=self.tokens['admin'], expected_status=200)
        if not success or 'id' not in project_response:
            self.log_test("Setup: Create test project", False, f"Status: {status}")
            return
        
        test_project_id = project_response['id']
        self.log_test("Setup: Create test project", True)
        
        # Create comprehensive associated data
        associated_items = []
        
        # Milestone
        milestone_data = {
            "project_id": test_project_id,
            "name": "Foundation Milestone for Delete Test",
            "due_date": "2025-03-01",
            "status": "in_progress",
            "notes": "Test milestone for deletion"
        }
        success, _, _ = self.make_request('POST', 'milestones', milestone_data, token=self.tokens['admin'])
        if success: associated_items.append("milestone")

        # Document
        doc_data = {
            "project_id": test_project_id,
            "name": "Test Blueprint for Deletion",
            "type": "plan",
            "content": "data:text/plain;base64,VGVzdCBkb2N1bWVudCBmb3IgZGVsZXRpb24=",
            "uploaded_by_name": "Test Admin"
        }
        success, _, _ = self.make_request('POST', 'documents', doc_data, token=self.tokens['admin'])
        if success: associated_items.append("document")

        # Inspection
        inspection_data = {
            "project_id": test_project_id,
            "inspector_name": "Test Inspector",
            "date": "2025-01-15",
            "status": "passed",
            "notes": "Foundation inspection for delete test",
            "photos": []
        }
        success, _, _ = self.make_request('POST', 'inspections', inspection_data, token=self.tokens['admin'])
        if success: associated_items.append("inspection")

        # Selection
        selection_data = {
            "project_id": test_project_id,
            "category": "flooring",
            "item": "Test Hardwood Flooring",
            "status": "approved",
            "notes": "Test selection for deletion"
        }
        success, _, _ = self.make_request('POST', 'selections', selection_data, 
                                       token=self.tokens.get('customer', self.tokens['admin']))
        if success: associated_items.append("selection")

        # Variation
        variation_data = {
            "project_id": test_project_id,
            "description": "Additional bathroom for delete test",
            "cost": 15000,
            "status": "pending"
        }
        success, _, _ = self.make_request('POST', 'variations', variation_data, token=self.tokens['admin'])
        if success: associated_items.append("variation")

        # Lead with tasks and associated data
        lead_data = {
            "name": "Delete Test Lead",
            "email": "deletetest@example.com",
            "phone": "+1234567890",
            "status": "qualified",
            "source": "Website",
            "notes": "Lead for comprehensive delete testing",
            "budget": 400000
        }
        success, lead_response, _ = self.make_request('POST', 'leads', lead_data, token=self.tokens['admin'])
        lead_id = None
        if success and 'id' in lead_response:
            lead_id = lead_response['id']
            associated_items.append("lead")
            
            # Create task workflow to link lead to project
            success, _, _ = self.make_request('POST', f'tasks/start-workflow?project_id={test_project_id}&lead_id={lead_id}&sales_consultant_id={self.users["admin"]["id"]}', 
                                            {}, token=self.tokens['admin'])
            if success: associated_items.append("task")
            
            # Lead document
            lead_doc_data = {
                "lead_id": lead_id,
                "name": "Delete Test Lead Contract",
                "type": "contract",
                "content": "data:text/plain;base64,VGVzdCBsZWFkIGNvbnRyYWN0",
                "uploaded_by_name": "Test Admin"
            }
            success, _, _ = self.make_request('POST', 'leads/documents', lead_doc_data, token=self.tokens['admin'])
            if success: associated_items.append("lead_document")
            
            # Lead photo
            lead_photo_data = {
                "lead_id": lead_id,
                "caption": "Delete Test Site Photo",
                "content": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/8A==",
                "uploaded_by_name": "Test Admin"
            }
            success, _, _ = self.make_request('POST', 'leads/photos', lead_photo_data, token=self.tokens['admin'])
            if success: associated_items.append("lead_photo")
            
            # Lead note
            lead_note_data = {
                "lead_id": lead_id,
                "content": "Important note about delete test lead",
                "created_by_name": "Test Admin"
            }
            success, _, _ = self.make_request('POST', 'leads/notes', lead_note_data, token=self.tokens['admin'])
            if success: associated_items.append("lead_note")

        print(f"  ✅ Created {len(associated_items)} associated items: {', '.join(associated_items)}")

        # Test 2: Admin role authorization (should succeed)
        print("\n2️⃣ AUTHORIZATION: Testing admin delete permission...")
        success, response, status = self.make_request('DELETE', f'projects/{test_project_id}', 
                                                    token=self.tokens['admin'], expected_status=200)
        if success and response.get('success') == True:
            self.log_test("Admin delete authorization", True)
            if 'message' in response and 'deleted successfully' in response['message']:
                self.log_test("Success message format", True)
            else:
                self.log_test("Success message format", False, f"Message: {response.get('message', 'None')}")
        else:
            self.log_test("Admin delete authorization", False, f"Status: {status}, Response: {response}")
            return

        # Test 3: Verify project deletion
        print("\n3️⃣ VERIFICATION: Confirming project deletion...")
        success, response, status = self.make_request('GET', f'projects/{test_project_id}', 
                                                    token=self.tokens['admin'], expected_status=404)
        if status == 404:
            self.log_test("Project deleted confirmation", True)
        else:
            self.log_test("Project deleted confirmation", False, f"Expected 404, got {status}")

        # Test 4: Verify cascading deletion
        print("\n4️⃣ CASCADING DELETION: Verifying all associated data deleted...")
        
        cascade_tests = [
            ("milestones", f'milestones/{test_project_id}'),
            ("documents", f'documents/{test_project_id}'),
            ("inspections", f'inspections/{test_project_id}'),
            ("selections", f'selections/{test_project_id}'),
            ("variations", f'variations/{test_project_id}')
        ]
        
        for item_type, endpoint in cascade_tests:
            success, response, status = self.make_request('GET', endpoint, token=self.tokens['admin'])
            if success and isinstance(response, list) and len(response) == 0:
                self.log_test(f"Cascading deletion - {item_type}", True)
            else:
                count = len(response) if isinstance(response, list) else "Error"
                self.log_test(f"Cascading deletion - {item_type}", False, f"Items remaining: {count}")

        # Verify lead-related data deletion
        if lead_id:
            lead_cascade_tests = [
                ("lead documents", f'leads/{lead_id}/documents'),
                ("lead photos", f'leads/{lead_id}/photos'),
                ("lead notes", f'leads/{lead_id}/notes')
            ]
            
            for item_type, endpoint in lead_cascade_tests:
                success, response, status = self.make_request('GET', endpoint, token=self.tokens['admin'])
                if success and isinstance(response, list) and len(response) == 0:
                    self.log_test(f"Cascading deletion - {item_type}", True)
                else:
                    count = len(response) if isinstance(response, list) else "Error"
                    self.log_test(f"Cascading deletion - {item_type}", False, f"Items remaining: {count}")

        # Test 5: Error conditions
        print("\n5️⃣ ERROR HANDLING: Testing error conditions...")
        
        # Non-admin user (should get 403)
        if 'customer' in self.tokens:
            # Create a new project for non-admin test
            test_project_data = {
                "name": "Non-Admin Delete Test",
                "client_id": self.users['customer']['id'],
                "client_name": "Test Client",
                "address": "789 Test Street",
                "status": "planning",
                "budget": 100000
            }
            success, project_response, _ = self.make_request('POST', 'projects', test_project_data, 
                                                          token=self.tokens['admin'])
            if success and 'id' in project_response:
                non_admin_project_id = project_response['id']
                
                success, response, status = self.make_request('DELETE', f'projects/{non_admin_project_id}', 
                                                            token=self.tokens['customer'], expected_status=403)
                if status == 403:
                    self.log_test("Non-admin forbidden (403)", True)
                else:
                    self.log_test("Non-admin forbidden (403)", False, f"Expected 403, got {status}")
                
                # Clean up
                self.make_request('DELETE', f'projects/{non_admin_project_id}', token=self.tokens['admin'])

        # Invalid token (should get 401)
        test_project_data = {
            "name": "Invalid Token Test",
            "client_id": "test-client",
            "client_name": "Test Client",
            "address": "999 Test Street",
            "status": "planning",
            "budget": 50000
        }
        success, project_response, _ = self.make_request('POST', 'projects', test_project_data, 
                                                      token=self.tokens['admin'])
        if success and 'id' in project_response:
            invalid_token_project_id = project_response['id']
            
            success, response, status = self.make_request('DELETE', f'projects/{invalid_token_project_id}', 
                                                        token='invalid-token-xyz', expected_status=401)
            if status == 401:
                self.log_test("Invalid token (401)", True)
            else:
                self.log_test("Invalid token (401)", False, f"Expected 401, got {status}")
            
            # Clean up
            self.make_request('DELETE', f'projects/{invalid_token_project_id}', token=self.tokens['admin'])

        # Non-existent project (should get 404)
        fake_project_id = "non-existent-project-12345"
        success, response, status = self.make_request('DELETE', f'projects/{fake_project_id}', 
                                                    token=self.tokens['admin'], expected_status=404)
        if status == 404:
            self.log_test("Non-existent project (404)", True)
        else:
            self.log_test("Non-existent project (404)", False, f"Expected 404, got {status}")

        print("\n✅ DELETE PROJECT FUNCTIONALITY TEST COMPLETED")

    def run_test(self):
        """Run the delete project test"""
        print("🚀 DELETE PROJECT FUNCTIONALITY TESTER")
        print("🌐 Testing against:", self.base_url)
        
        self.setup_users()
        self.test_delete_project_comprehensive()
        
        print(f"\n📊 FINAL RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.failed_tests:
            print("\n❌ FAILED TESTS:")
            for failed in self.failed_tests:
                print(f"  • {failed['test']}: {failed['error']}")
        else:
            print("\n🎉 ALL TESTS PASSED!")
        
        return self.tests_passed == self.tests_run

def main():
    tester = DeleteProjectTester()
    success = tester.run_test()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())