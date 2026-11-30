#!/usr/bin/env python3
"""Quick test to verify projects list returns 3+ projects."""
import requests
import json

BASE_URL = "https://bcb8133d-ad82-4f07-978d-61c611b4ce22.preview.emergentagent.com/api"
LOGIN_EMAIL = "donas@gmail.com"
LOGIN_PASSWORD = "Ads102030@@"

# Login
print("Logging in...")
response = requests.post(
    f"{BASE_URL}/auth/login",
    json={"identifier": LOGIN_EMAIL, "password": LOGIN_PASSWORD},
    timeout=10
)

if response.status_code != 200:
    print(f"❌ Login failed: {response.status_code}")
    exit(1)

token = response.json().get("token")
print(f"✅ Login successful")

# Get projects
print("\nGetting projects list...")
response = requests.get(
    f"{BASE_URL}/projects",
    headers={"Authorization": f"Bearer {token}"},
    timeout=10
)

if response.status_code != 200:
    print(f"❌ Failed to get projects: {response.status_code}")
    exit(1)

projects = response.json()
print(f"\n✅ Projects list retrieved: {len(projects)} projects")

for p in projects:
    print(f"  - {p.get('name')} (slug: {p.get('slug')}, template: {p.get('template', 'operador')})")

if len(projects) >= 3:
    print(f"\n✅ PASS: Found {len(projects)} projects (expected 3+)")
    
    # Check for specific projects
    expected = ["Projeto 1", "Projeto 2", "Concurso IBGE"]
    found = [p.get('name') for p in projects]
    
    for exp in expected:
        if exp in found:
            print(f"  ✓ {exp} found")
        else:
            print(f"  ✗ {exp} NOT found")
else:
    print(f"\n❌ FAIL: Found {len(projects)} projects (expected 3+)")
