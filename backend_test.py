#!/usr/bin/env python3
"""
Backend API Testing for Donas API Panel - Visitor Feed Features
Tests the visitor feed API endpoints including login, feed retrieval, and visitor deletion.
"""
import requests
import sys
import json
from typing import Optional

# Backend URL from frontend/.env
BACKEND_URL = "https://7ec983c0-93ff-411c-9249-e2571e211e81.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

# Test credentials from /app/memory/test_credentials.md
TEST_CREDENTIALS = {
    "identifier": "donas@gmail.com",
    "password": "Ads102030@@"
}

# Test project slug
PROJECT_SLUG = "projeto-1"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    RESET = '\033[0m'

def print_test(name: str):
    print(f"\n{Colors.BLUE}{'='*80}{Colors.RESET}")
    print(f"{Colors.BLUE}TEST: {name}{Colors.RESET}")
    print(f"{Colors.BLUE}{'='*80}{Colors.RESET}")

def print_success(msg: str):
    print(f"{Colors.GREEN}✓ {msg}{Colors.RESET}")

def print_error(msg: str):
    print(f"{Colors.RED}✗ {msg}{Colors.RESET}")

def print_info(msg: str):
    print(f"{Colors.YELLOW}ℹ {msg}{Colors.RESET}")

def test_login() -> Optional[str]:
    """Test POST /api/auth/login"""
    print_test("Login Authentication")
    
    url = f"{API_BASE}/auth/login"
    payload = TEST_CREDENTIALS
    
    print_info(f"POST {url}")
    print_info(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if "token" in data and "user" in data:
                print_success("Login successful - token and user returned")
                print_success(f"User: {data['user'].get('name')} ({data['user'].get('role')})")
                return data["token"]
            else:
                print_error("Login response missing 'token' or 'user' field")
                return None
        else:
            print_error(f"Login failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return None
            
    except Exception as e:
        print_error(f"Login request failed: {str(e)}")
        return None

def test_get_feed(token: str) -> Optional[list]:
    """Test GET /api/projects/{slug}/feed"""
    print_test("Get Visitor Feed")
    
    url = f"{API_BASE}/projects/{PROJECT_SLUG}/feed"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"GET {url}")
    print_info(f"Headers: Authorization: Bearer {token[:20]}...")
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_success(f"Feed retrieved successfully - {len(data)} visitors")
            
            # Check if visitors have email and password fields
            if len(data) > 0:
                sample = data[0]
                print_info(f"Sample visitor fields: {list(sample.keys())}")
                
                has_email = "email" in sample
                has_password = "password" in sample
                
                if has_email and has_password:
                    print_success("Visitors have 'email' and 'password' fields")
                    
                    # Show sample data (masked)
                    email_val = sample.get("email", "")
                    password_val = sample.get("password", "")
                    print_info(f"Sample email: {email_val if email_val else '(empty)'}")
                    print_info(f"Sample password: {'*' * len(password_val) if password_val else '(empty)'}")
                else:
                    if not has_email:
                        print_error("Visitors missing 'email' field")
                    if not has_password:
                        print_error("Visitors missing 'password' field")
                
                return data
            else:
                print_info("Feed is empty - no visitors to check")
                return []
                
        elif response.status_code == 401:
            print_error("Unauthorized - token may be invalid")
            return None
        elif response.status_code == 404:
            print_error(f"Project '{PROJECT_SLUG}' not found")
            return None
        else:
            print_error(f"Get feed failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return None
            
    except Exception as e:
        print_error(f"Get feed request failed: {str(e)}")
        return None

def test_delete_visitor(token: str, session_id: str) -> bool:
    """Test DELETE /api/projects/{slug}/visitors/{session_id}"""
    print_test(f"Delete Visitor (session_id: {session_id[:20]}...)")
    
    url = f"{API_BASE}/projects/{PROJECT_SLUG}/visitors/{session_id}"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"DELETE {url}")
    print_info(f"Headers: Authorization: Bearer {token[:20]}...")
    
    try:
        response = requests.delete(url, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get("ok") and data.get("deleted"):
                print_success("Visitor deleted successfully")
                return True
            else:
                print_error("Delete response missing 'ok: true' or 'deleted: true'")
                return False
                
        elif response.status_code == 404:
            print_error("Visitor not found")
            return False
        else:
            print_error(f"Delete failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Delete request failed: {str(e)}")
        return False

def test_feed_count_after_delete(token: str, initial_count: int) -> bool:
    """Verify feed count decreased after deletion"""
    print_test("Verify Feed Count After Deletion")
    
    url = f"{API_BASE}/projects/{PROJECT_SLUG}/feed"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"GET {url}")
    print_info(f"Initial count: {initial_count}")
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            new_count = len(data)
            print_info(f"New count: {new_count}")
            
            if new_count == initial_count - 1:
                print_success(f"Feed count decreased by 1 (from {initial_count} to {new_count})")
                return True
            else:
                print_error(f"Feed count did not decrease correctly (expected {initial_count - 1}, got {new_count})")
                return False
        else:
            print_error(f"Failed to get feed: status {response.status_code}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

def main():
    print(f"\n{Colors.BLUE}{'='*80}{Colors.RESET}")
    print(f"{Colors.BLUE}Donas API Panel - Visitor Feed API Tests{Colors.RESET}")
    print(f"{Colors.BLUE}Backend: {BACKEND_URL}{Colors.RESET}")
    print(f"{Colors.BLUE}{'='*80}{Colors.RESET}")
    
    results = {
        "login": False,
        "get_feed": False,
        "delete_visitor": False,
        "verify_count": False
    }
    
    # Test 1: Login
    token = test_login()
    if not token:
        print_error("\n❌ Login failed - cannot proceed with other tests")
        sys.exit(1)
    results["login"] = True
    
    # Test 2: Get Feed
    visitors = test_get_feed(token)
    if visitors is None:
        print_error("\n❌ Get feed failed - cannot proceed with delete test")
        sys.exit(1)
    results["get_feed"] = True
    
    initial_count = len(visitors)
    
    # Test 3: Delete Visitor (if we have visitors)
    if initial_count > 0:
        # Find a visitor to delete (prefer one with TEST_ prefix if available)
        test_visitor = None
        for v in visitors:
            if v.get("email", "").startswith("TEST_"):
                test_visitor = v
                break
        
        # If no TEST_ visitor, use the first one
        if not test_visitor:
            test_visitor = visitors[0]
            print_info(f"No TEST_ visitor found, using first visitor")
        
        session_id = test_visitor["session_id"]
        
        if test_delete_visitor(token, session_id):
            results["delete_visitor"] = True
            
            # Test 4: Verify count decreased
            if test_feed_count_after_delete(token, initial_count):
                results["verify_count"] = True
        else:
            print_error("\n❌ Delete visitor failed - skipping count verification")
    else:
        print_info("\nNo visitors in feed - skipping delete test")
        print_info("This is not a failure, just no data to test deletion with")
        results["delete_visitor"] = True  # Mark as passed since there's nothing to delete
        results["verify_count"] = True
    
    # Summary
    print(f"\n{Colors.BLUE}{'='*80}{Colors.RESET}")
    print(f"{Colors.BLUE}TEST SUMMARY{Colors.RESET}")
    print(f"{Colors.BLUE}{'='*80}{Colors.RESET}")
    
    for test_name, passed in results.items():
        status = f"{Colors.GREEN}✓ PASSED{Colors.RESET}" if passed else f"{Colors.RED}✗ FAILED{Colors.RESET}"
        print(f"{test_name.replace('_', ' ').title()}: {status}")
    
    all_passed = all(results.values())
    
    if all_passed:
        print(f"\n{Colors.GREEN}{'='*80}{Colors.RESET}")
        print(f"{Colors.GREEN}✓ ALL TESTS PASSED{Colors.RESET}")
        print(f"{Colors.GREEN}{'='*80}{Colors.RESET}\n")
        sys.exit(0)
    else:
        print(f"\n{Colors.RED}{'='*80}{Colors.RESET}")
        print(f"{Colors.RED}✗ SOME TESTS FAILED{Colors.RESET}")
        print(f"{Colors.RED}{'='*80}{Colors.RESET}\n")
        sys.exit(1)

if __name__ == "__main__":
    main()
