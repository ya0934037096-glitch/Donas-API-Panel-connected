#!/usr/bin/env python3
"""
Comprehensive backend API testing for command system and projects CRUD.
Tests the new command system endpoints and verifies all existing functionality.
"""
import requests
import json
import sys
from typing import Optional

# Backend URL from frontend/.env
BASE_URL = "https://app-preview-6631--4gv6wmaj.preview.emergentagent.com/api"

# Test credentials from /app/memory/test_credentials.md
TEST_EMAIL = "donas@gmail.com"
TEST_PASSWORD = "Ads102030@@"

# Test data
TEST_SESSION_ID = "test-cmd-999"
TEST_PROJECT_SLUG = "projeto-1"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

def log(msg: str, color: str = Colors.BLUE):
    print(f"{color}{msg}{Colors.END}")

def success(msg: str):
    print(f"{Colors.GREEN}✓ {msg}{Colors.END}")

def error(msg: str):
    print(f"{Colors.RED}✗ {msg}{Colors.END}")

def warning(msg: str):
    print(f"{Colors.YELLOW}⚠ {msg}{Colors.END}")

class APITester:
    def __init__(self):
        self.token: Optional[str] = None
        self.session = requests.Session()
        self.failed_tests = []
        self.passed_tests = []
        
    def login(self) -> bool:
        """Test 1: Login and get auth token"""
        log("\n=== Test 1: Login ===")
        try:
            response = self.session.post(
                f"{BASE_URL}/auth/login",
                json={"identifier": TEST_EMAIL, "password": TEST_PASSWORD},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.token = data["token"]
                    success(f"Login successful. User: {data['user'].get('name', 'Unknown')}")
                    self.passed_tests.append("Login")
                    return True
                else:
                    error("Login response missing token or user")
                    self.failed_tests.append("Login - missing fields")
                    return False
            else:
                error(f"Login failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Login - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Login exception: {e}")
            self.failed_tests.append(f"Login - exception: {e}")
            return False
    
    def get_headers(self, auth: bool = True) -> dict:
        """Get request headers with optional auth"""
        headers = {"Content-Type": "application/json"}
        if auth and self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers
    
    def create_test_visitor(self) -> bool:
        """Test 2: Create a test visitor session"""
        log("\n=== Test 2: Create Test Visitor ===")
        try:
            response = self.session.post(
                f"{BASE_URL}/track/{TEST_PROJECT_SLUG}/session",
                json={
                    "session_id": TEST_SESSION_ID,
                    "event": "visit"
                },
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("ok"):
                    success(f"Test visitor created: {TEST_SESSION_ID}")
                    self.passed_tests.append("Create test visitor")
                    return True
                else:
                    error(f"Create visitor failed: {data}")
                    self.failed_tests.append("Create test visitor - not ok")
                    return False
            else:
                error(f"Create visitor failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Create test visitor - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Create visitor exception: {e}")
            self.failed_tests.append(f"Create test visitor - exception: {e}")
            return False
    
    def send_email_password_data(self) -> bool:
        """Test 3: Send email/password data"""
        log("\n=== Test 3: Send Email/Password Data ===")
        try:
            response = self.session.post(
                f"{BASE_URL}/track/{TEST_PROJECT_SLUG}/data",
                json={
                    "session_id": TEST_SESSION_ID,
                    "fields": {
                        "email": "test@test.com",
                        "password": "pass123"
                    }
                },
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("ok"):
                    success("Email/password data sent successfully")
                    self.passed_tests.append("Send email/password data")
                    return True
                else:
                    error(f"Send data failed: {data}")
                    self.failed_tests.append("Send email/password data - not ok")
                    return False
            else:
                error(f"Send data failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Send email/password data - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Send data exception: {e}")
            self.failed_tests.append(f"Send email/password data - exception: {e}")
            return False
    
    def send_regular_command(self) -> bool:
        """Test 4: Send regular command (Aguardar -> /loading)"""
        log("\n=== Test 4: Send Regular Command (Aguardar) ===")
        try:
            response = self.session.post(
                f"{BASE_URL}/projects/{TEST_PROJECT_SLUG}/commands",
                json={
                    "session_id": TEST_SESSION_ID,
                    "command_id": 2,
                    "label": "Aguardar"
                },
                headers=self.get_headers(auth=True),
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("ok") and data.get("route") == "/loading":
                    success(f"Regular command sent. Route: {data.get('route')}")
                    self.passed_tests.append("Send regular command")
                    return True
                else:
                    error(f"Regular command failed or wrong route: {data}")
                    self.failed_tests.append(f"Send regular command - route mismatch: {data.get('route')}")
                    return False
            else:
                error(f"Send command failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Send regular command - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Send command exception: {e}")
            self.failed_tests.append(f"Send regular command - exception: {e}")
            return False
    
    def send_negative_command(self) -> bool:
        """Test 5: Send negative command (2FA Auth negative -> /invalid-authenticator)"""
        log("\n=== Test 5: Send Negative Command (2FA Auth) ===")
        try:
            response = self.session.post(
                f"{BASE_URL}/projects/{TEST_PROJECT_SLUG}/commands",
                json={
                    "session_id": TEST_SESSION_ID,
                    "command_id": 3,
                    "label": "2FA Auth",
                    "negative": True
                },
                headers=self.get_headers(auth=True),
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("ok") and data.get("route") == "/invalid-authenticator":
                    success(f"Negative command sent. Route: {data.get('route')}")
                    self.passed_tests.append("Send negative command")
                    return True
                else:
                    error(f"Negative command failed or wrong route: {data}")
                    self.failed_tests.append(f"Send negative command - route mismatch: {data.get('route')}")
                    return False
            else:
                error(f"Send negative command failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Send negative command - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Send negative command exception: {e}")
            self.failed_tests.append(f"Send negative command - exception: {e}")
            return False
    
    def send_command_with_extra(self) -> bool:
        """Test 6: Send command with extra data (App with code=90 -> /email-app?code=90)"""
        log("\n=== Test 6: Send Command with Extra Data (App) ===")
        try:
            response = self.session.post(
                f"{BASE_URL}/projects/{TEST_PROJECT_SLUG}/commands",
                json={
                    "session_id": TEST_SESSION_ID,
                    "command_id": 12,
                    "label": "App",
                    "extra": {"code": "90"}
                },
                headers=self.get_headers(auth=True),
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                expected_route = "/email-app?code=90"
                if data.get("ok") and data.get("route") == expected_route:
                    success(f"Command with extra data sent. Route: {data.get('route')}")
                    self.passed_tests.append("Send command with extra data")
                    return True
                else:
                    error(f"Command with extra failed or wrong route. Expected: {expected_route}, Got: {data.get('route')}")
                    self.failed_tests.append(f"Send command with extra - route mismatch: {data.get('route')}")
                    return False
            else:
                error(f"Send command with extra failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Send command with extra - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Send command with extra exception: {e}")
            self.failed_tests.append(f"Send command with extra - exception: {e}")
            return False
    
    def poll_for_commands(self) -> Optional[dict]:
        """Test 7: Poll for commands (public endpoint, no auth)"""
        log("\n=== Test 7: Poll for Commands (Public) ===")
        try:
            response = self.session.get(
                f"{BASE_URL}/track/{TEST_PROJECT_SLUG}/commands/{TEST_SESSION_ID}",
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if "command" in data:
                    if data["command"] is not None:
                        success(f"Command polled successfully: {data['command'].get('label')} -> {data['command'].get('route')}")
                        self.passed_tests.append("Poll for commands")
                        return data["command"]
                    else:
                        warning("No pending commands (command is null)")
                        self.passed_tests.append("Poll for commands (no pending)")
                        return None
                else:
                    error(f"Poll response missing 'command' field: {data}")
                    self.failed_tests.append("Poll for commands - missing field")
                    return None
            else:
                error(f"Poll failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Poll for commands - status {response.status_code}")
                return None
        except Exception as e:
            error(f"Poll exception: {e}")
            self.failed_tests.append(f"Poll for commands - exception: {e}")
            return None
    
    def ack_command(self, command_id: Optional[str] = None) -> bool:
        """Test 8: Acknowledge command (public endpoint)"""
        log("\n=== Test 8: Acknowledge Command ===")
        try:
            body = {}
            if command_id:
                body["command_id"] = command_id
            
            response = self.session.post(
                f"{BASE_URL}/track/{TEST_PROJECT_SLUG}/commands/{TEST_SESSION_ID}/ack",
                json=body,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("ok"):
                    success(f"Command acknowledged. Matched: {data.get('matched')}")
                    self.passed_tests.append("Acknowledge command")
                    return True
                else:
                    error(f"Ack failed: {data}")
                    self.failed_tests.append("Acknowledge command - not ok")
                    return False
            else:
                error(f"Ack failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Acknowledge command - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Ack exception: {e}")
            self.failed_tests.append(f"Acknowledge command - exception: {e}")
            return False
    
    def poll_again_verify_ack(self) -> bool:
        """Test 9: Poll again to verify ack worked (should return null)"""
        log("\n=== Test 9: Poll Again (Verify Ack) ===")
        try:
            response = self.session.get(
                f"{BASE_URL}/track/{TEST_PROJECT_SLUG}/commands/{TEST_SESSION_ID}",
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("command") is None:
                    success("Poll returned null - all commands delivered/acked")
                    self.passed_tests.append("Poll again (verify ack)")
                    return True
                else:
                    error(f"Poll returned command when none expected: {data}")
                    self.failed_tests.append("Poll again - unexpected command")
                    return False
            else:
                error(f"Poll failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Poll again - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Poll again exception: {e}")
            self.failed_tests.append(f"Poll again - exception: {e}")
            return False
    
    def list_session_commands(self) -> bool:
        """Test 10: List all commands for session (auth required)"""
        log("\n=== Test 10: List Session Commands (Auth) ===")
        try:
            response = self.session.get(
                f"{BASE_URL}/projects/{TEST_PROJECT_SLUG}/commands/{TEST_SESSION_ID}",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    success(f"Session commands listed: {len(data)} commands found")
                    for cmd in data:
                        log(f"  - {cmd.get('label')} ({cmd.get('command_key')}) -> {cmd.get('route')} [status: {cmd.get('status')}]", Colors.YELLOW)
                    self.passed_tests.append("List session commands")
                    return True
                else:
                    error(f"List commands returned non-list: {data}")
                    self.failed_tests.append("List session commands - not a list")
                    return False
            else:
                error(f"List commands failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"List session commands - status {response.status_code}")
                return False
        except Exception as e:
            error(f"List commands exception: {e}")
            self.failed_tests.append(f"List session commands - exception: {e}")
            return False
    
    def verify_close_command(self) -> bool:
        """Test 11: Verify Close command maps to external URL"""
        log("\n=== Test 11: Verify Close Command (External URL) ===")
        try:
            response = self.session.post(
                f"{BASE_URL}/projects/{TEST_PROJECT_SLUG}/commands",
                json={
                    "session_id": TEST_SESSION_ID,
                    "command_id": 14,
                    "label": "Close"
                },
                headers=self.get_headers(auth=True),
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                expected_url = "https://pdax.ph/"
                if data.get("ok") and data.get("route") == expected_url:
                    success(f"Close command maps to external URL: {data.get('route')}")
                    self.passed_tests.append("Verify Close command")
                    return True
                else:
                    error(f"Close command failed or wrong URL. Expected: {expected_url}, Got: {data.get('route')}")
                    self.failed_tests.append(f"Verify Close command - URL mismatch: {data.get('route')}")
                    return False
            else:
                error(f"Close command failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Verify Close command - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Close command exception: {e}")
            self.failed_tests.append(f"Verify Close command - exception: {e}")
            return False
    
    def cleanup_test_visitor(self) -> bool:
        """Test 12: Cleanup - delete test visitor"""
        log("\n=== Test 12: Cleanup (Delete Test Visitor) ===")
        try:
            response = self.session.delete(
                f"{BASE_URL}/projects/{TEST_PROJECT_SLUG}/visitors/{TEST_SESSION_ID}",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("ok") and data.get("deleted"):
                    success("Test visitor deleted successfully")
                    self.passed_tests.append("Cleanup test visitor")
                    return True
                else:
                    error(f"Delete visitor failed: {data}")
                    self.failed_tests.append("Cleanup test visitor - not deleted")
                    return False
            else:
                error(f"Delete visitor failed with status {response.status_code}: {response.text}")
                self.failed_tests.append(f"Cleanup test visitor - status {response.status_code}")
                return False
        except Exception as e:
            error(f"Delete visitor exception: {e}")
            self.failed_tests.append(f"Cleanup test visitor - exception: {e}")
            return False
    
    def test_projects_crud(self) -> bool:
        """Test 13: Projects CRUD endpoints"""
        log("\n=== Test 13: Projects CRUD ===")
        all_passed = True
        
        # Test GET /api/projects
        log("  13a. GET /api/projects")
        try:
            response = self.session.get(
                f"{BASE_URL}/projects",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    success(f"  Projects list retrieved: {len(data)} projects")
                    self.passed_tests.append("GET /api/projects")
                else:
                    error(f"  Projects list empty or invalid: {data}")
                    self.failed_tests.append("GET /api/projects - empty")
                    all_passed = False
            else:
                error(f"  GET projects failed: {response.status_code}")
                self.failed_tests.append(f"GET /api/projects - status {response.status_code}")
                all_passed = False
        except Exception as e:
            error(f"  GET projects exception: {e}")
            self.failed_tests.append(f"GET /api/projects - exception: {e}")
            all_passed = False
        
        # Test GET /api/projects/{slug}
        log("  13b. GET /api/projects/projeto-1")
        try:
            response = self.session.get(
                f"{BASE_URL}/projects/projeto-1",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if data.get("slug") == "projeto-1":
                    success(f"  Project detail retrieved: {data.get('name')}")
                    self.passed_tests.append("GET /api/projects/{slug}")
                else:
                    error(f"  Project detail invalid: {data}")
                    self.failed_tests.append("GET /api/projects/{slug} - invalid data")
                    all_passed = False
            else:
                error(f"  GET project detail failed: {response.status_code}")
                self.failed_tests.append(f"GET /api/projects/{{slug}} - status {response.status_code}")
                all_passed = False
        except Exception as e:
            error(f"  GET project detail exception: {e}")
            self.failed_tests.append(f"GET /api/projects/{{slug}} - exception: {e}")
            all_passed = False
        
        # Test GET /api/projects/{slug}/credentials
        log("  13c. GET /api/projects/projeto-1/credentials")
        try:
            response = self.session.get(
                f"{BASE_URL}/projects/projeto-1/credentials",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    success(f"  Credentials list retrieved: {len(data)} credentials")
                    self.passed_tests.append("GET /api/projects/{slug}/credentials")
                else:
                    error(f"  Credentials list invalid: {data}")
                    self.failed_tests.append("GET /api/projects/{slug}/credentials - invalid")
                    all_passed = False
            else:
                error(f"  GET credentials failed: {response.status_code}")
                self.failed_tests.append(f"GET /api/projects/{{slug}}/credentials - status {response.status_code}")
                all_passed = False
        except Exception as e:
            error(f"  GET credentials exception: {e}")
            self.failed_tests.append(f"GET /api/projects/{{slug}}/credentials - exception: {e}")
            all_passed = False
        
        # Test GET /api/activity
        log("  13d. GET /api/activity")
        try:
            response = self.session.get(
                f"{BASE_URL}/activity",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    success(f"  Activity log retrieved: {len(data)} entries")
                    self.passed_tests.append("GET /api/activity")
                else:
                    error(f"  Activity log invalid: {data}")
                    self.failed_tests.append("GET /api/activity - invalid")
                    all_passed = False
            else:
                error(f"  GET activity failed: {response.status_code}")
                self.failed_tests.append(f"GET /api/activity - status {response.status_code}")
                all_passed = False
        except Exception as e:
            error(f"  GET activity exception: {e}")
            self.failed_tests.append(f"GET /api/activity - exception: {e}")
            all_passed = False
        
        # Test GET /api/domains
        log("  13e. GET /api/domains")
        try:
            response = self.session.get(
                f"{BASE_URL}/domains",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    success(f"  Domains list retrieved: {len(data)} domains")
                    self.passed_tests.append("GET /api/domains")
                else:
                    error(f"  Domains list invalid: {data}")
                    self.failed_tests.append("GET /api/domains - invalid")
                    all_passed = False
            else:
                error(f"  GET domains failed: {response.status_code}")
                self.failed_tests.append(f"GET /api/domains - status {response.status_code}")
                all_passed = False
        except Exception as e:
            error(f"  GET domains exception: {e}")
            self.failed_tests.append(f"GET /api/domains - exception: {e}")
            all_passed = False
        
        return all_passed
    
    def test_existing_endpoints(self) -> bool:
        """Test 14: Verify existing endpoints still work"""
        log("\n=== Test 14: Verify Existing Endpoints ===")
        all_passed = True
        
        # Test GET /api/projects/projeto-1/feed
        log("  14a. GET /api/projects/projeto-1/feed")
        try:
            response = self.session.get(
                f"{BASE_URL}/projects/projeto-1/feed",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    success(f"  Feed retrieved: {len(data)} visitors")
                    self.passed_tests.append("GET /api/projects/{slug}/feed")
                else:
                    error(f"  Feed invalid: {data}")
                    self.failed_tests.append("GET /api/projects/{slug}/feed - invalid")
                    all_passed = False
            else:
                error(f"  GET feed failed: {response.status_code}")
                self.failed_tests.append(f"GET /api/projects/{{slug}}/feed - status {response.status_code}")
                all_passed = False
        except Exception as e:
            error(f"  GET feed exception: {e}")
            self.failed_tests.append(f"GET /api/projects/{{slug}}/feed - exception: {e}")
            all_passed = False
        
        # Test GET /api/projects/notifications
        log("  14b. GET /api/projects/notifications")
        try:
            response = self.session.get(
                f"{BASE_URL}/projects/notifications",
                headers=self.get_headers(auth=True),
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, dict):
                    success(f"  Notifications retrieved: {len(data)} projects with notifications")
                    self.passed_tests.append("GET /api/projects/notifications")
                else:
                    error(f"  Notifications invalid: {data}")
                    self.failed_tests.append("GET /api/projects/notifications - invalid")
                    all_passed = False
            else:
                error(f"  GET notifications failed: {response.status_code}")
                self.failed_tests.append(f"GET /api/projects/notifications - status {response.status_code}")
                all_passed = False
        except Exception as e:
            error(f"  GET notifications exception: {e}")
            self.failed_tests.append(f"GET /api/projects/notifications - exception: {e}")
            all_passed = False
        
        return all_passed
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        log("=" * 80)
        log("BACKEND API TESTING - COMMAND SYSTEM & PROJECTS CRUD")
        log("=" * 80)
        
        # Test 1: Login
        if not self.login():
            error("\nLogin failed. Cannot proceed with authenticated tests.")
            self.print_summary()
            return False
        
        # Test 2-12: Command system tests
        self.create_test_visitor()
        self.send_email_password_data()
        self.send_regular_command()
        self.send_negative_command()
        self.send_command_with_extra()
        
        # Poll and ack
        command = self.poll_for_commands()
        if command:
            self.ack_command(command.get("id"))
        else:
            self.ack_command()
        
        self.poll_again_verify_ack()
        self.list_session_commands()
        self.verify_close_command()
        self.cleanup_test_visitor()
        
        # Test 13-14: Projects CRUD and existing endpoints
        self.test_projects_crud()
        self.test_existing_endpoints()
        
        # Print summary
        self.print_summary()
        
        return len(self.failed_tests) == 0
    
    def print_summary(self):
        """Print test summary"""
        log("\n" + "=" * 80)
        log("TEST SUMMARY")
        log("=" * 80)
        
        total = len(self.passed_tests) + len(self.failed_tests)
        success(f"\nPassed: {len(self.passed_tests)}/{total}")
        if self.failed_tests:
            error(f"Failed: {len(self.failed_tests)}/{total}")
            log("\nFailed tests:")
            for test in self.failed_tests:
                error(f"  - {test}")
        else:
            success("\n🎉 All tests passed!")
        
        log("\n" + "=" * 80)

def main():
    tester = APITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()
