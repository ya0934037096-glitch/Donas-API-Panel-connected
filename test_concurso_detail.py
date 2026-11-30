#!/usr/bin/env python3
"""Test GET /api/projects/concurso-ibge endpoint."""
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

# Get concurso-ibge project detail
print("\nGetting concurso-ibge project detail...")
response = requests.get(
    f"{BASE_URL}/projects/concurso-ibge",
    headers={"Authorization": f"Bearer {token}"},
    timeout=10
)

if response.status_code != 200:
    print(f"❌ Failed to get project: {response.status_code}")
    print(response.text)
    exit(1)

project = response.json()
print(f"\n✅ Project detail retrieved")
print(f"  Name: {project.get('name')}")
print(f"  Slug: {project.get('slug')}")
print(f"  Template: {project.get('template')}")
print(f"  Tagline: {project.get('tagline')}")
print(f"  Description: {project.get('description')}")

if project.get('template') == 'concurso':
    print(f"\n✅ PASS: Project has template='concurso'")
else:
    print(f"\n❌ FAIL: Project template is '{project.get('template')}', expected 'concurso'")
