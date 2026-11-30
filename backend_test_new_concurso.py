#!/usr/bin/env python3
"""
Backend test for NEW Concurso endpoints added to Donas API Panel.
Tests the review request requirements:
1. GET /api/projects/concurso-ibge/candidates - should return 8+ candidates
2. GET /api/projects/concurso-ibge/candidates/{id} - single candidate detail
3. GET /api/projects/concurso-ibge/concurso/settings - should return settings
4. PUT /api/projects/concurso-ibge/concurso/settings - save settings
5. GET /api/projects/concurso-ibge/concurso/documents - candidates with doc_type
6. GET /api/projects/concurso-ibge/concurso/dashboard - dashboard data
7. Verify operador project still works: GET /api/projects/projeto-1
"""

import requests
import sys
import json

# Backend URL from frontend/.env
BASE_URL = "https://bcb8133d-ad82-4f07-978d-61c611b4ce22.preview.emergentagent.com/api"

# Test credentials
LOGIN_EMAIL = "donas@gmail.com"
LOGIN_PASSWORD = "Ads102030@@"

def print_test(num, desc):
    print(f"\n{'='*80}")
    print(f"TEST {num}: {desc}")
    print('='*80)

def print_pass(msg):
    print(f"✅ PASS: {msg}")

def print_fail(msg):
    print(f"❌ FAIL: {msg}")
    
def print_info(msg):
    print(f"ℹ️  INFO: {msg}")

# Test counter
test_count = 0
pass_count = 0
fail_count = 0

def run_test(test_func):
    global test_count, pass_count, fail_count
    test_count += 1
    try:
        result = test_func()
        if result:
            pass_count += 1
            return True
        else:
            fail_count += 1
            return False
    except Exception as e:
        print_fail(f"Exception: {e}")
        fail_count += 1
        return False

# ============================================================================
# TEST 1: Login
# ============================================================================
def test_login():
    print_test(1, "POST /api/auth/login - Get authentication token")
    
    response = requests.post(
        f"{BASE_URL}/auth/login",
        json={"identifier": LOGIN_EMAIL, "password": LOGIN_PASSWORD},
        timeout=10
    )
    
    print_info(f"Status: {response.status_code}")
    
    if response.status_code != 200:
        print_fail(f"Login failed with status {response.status_code}")
        print_info(f"Response: {response.text}")
        return False
    
    data = response.json()
    
    if "token" not in data:
        print_fail("No token in response")
        return False
    
    if "user" not in data:
        print_fail("No user in response")
        return False
    
    global TOKEN
    TOKEN = data["token"]
    
    print_pass(f"Login successful")
    print_info(f"User: {data['user'].get('name')} ({data['user'].get('role')})")
    print_info(f"Token: {TOKEN[:20]}...")
    
    return True

# ============================================================================
# TEST 2: GET /api/projects/concurso-ibge/candidates - List candidates
# ============================================================================
def test_list_candidates():
    print_test(2, "GET /api/projects/concurso-ibge/candidates - List all candidates (should return 8+)")
    
    headers = {"Authorization": f"Bearer {TOKEN}"}
    response = requests.get(
        f"{BASE_URL}/projects/concurso-ibge/candidates",
        headers=headers,
        timeout=10
    )
    
    print_info(f"Status: {response.status_code}")
    
    if response.status_code != 200:
        print_fail(f"Request failed with status {response.status_code}")
        print_info(f"Response: {response.text}")
        return False
    
    candidates = response.json()
    
    if not isinstance(candidates, list):
        print_fail(f"Expected list, got {type(candidates)}")
        return False
    
    print_info(f"Found {len(candidates)} candidates")
    
    if len(candidates) < 8:
        print_fail(f"Expected 8+ candidates, got {len(candidates)}")
        return False
    
    # Check required fields in first candidate
    if len(candidates) > 0:
        c = candidates[0]
        required_fields = ["name", "cpf", "cargo", "email", "uf", "uf_prova", "protocolo", 
                          "concurso_nome", "doc_type", "value", "status", "device"]
        
        missing = [f for f in required_fields if f not in c]
        if missing:
            print_fail(f"Missing fields in candidate: {missing}")
            return False
        
        print_info(f"Sample candidate: {c.get('name')} - CPF: {c.get('cpf')} - Cargo: {c.get('cargo')}")
        print_info(f"  Email: {c.get('email')}, UF: {c.get('uf')}, Status: {c.get('status')}")
        print_info(f"  Value: R$ {c.get('value')}, Device: {c.get('device')}")
    
    # Store first candidate ID for next test
    global CANDIDATE_ID
    CANDIDATE_ID = candidates[0].get("id") if len(candidates) > 0 else None
    
    print_pass(f"Found {len(candidates)} candidates with all required fields")
    return True

# ============================================================================
# TEST 3: GET /api/projects/concurso-ibge/candidates/{id} - Single candidate detail
# ============================================================================
def test_get_candidate_detail():
    print_test(3, f"GET /api/projects/concurso-ibge/candidates/{{id}} - Get single candidate detail")
    
    if not CANDIDATE_ID:
        print_fail("No candidate ID available from previous test")
        return False
    
    headers = {"Authorization": f"Bearer {TOKEN}"}
    response = requests.get(
        f"{BASE_URL}/projects/concurso-ibge/candidates/{CANDIDATE_ID}",
        headers=headers,
        timeout=10
    )
    
    print_info(f"Status: {response.status_code}")
    print_info(f"Candidate ID: {CANDIDATE_ID}")
    
    if response.status_code != 200:
        print_fail(f"Request failed with status {response.status_code}")
        print_info(f"Response: {response.text}")
        return False
    
    candidate = response.json()
    
    if not isinstance(candidate, dict):
        print_fail(f"Expected dict, got {type(candidate)}")
        return False
    
    # Check required fields
    required_fields = ["id", "name", "cpf", "cargo", "email", "uf", "uf_prova", "protocolo", 
                      "concurso_nome", "value", "status", "device"]
    
    missing = [f for f in required_fields if f not in candidate]
    if missing:
        print_fail(f"Missing fields: {missing}")
        return False
    
    print_info(f"Candidate: {candidate.get('name')}")
    print_info(f"  CPF: {candidate.get('cpf')}")
    print_info(f"  Cargo: {candidate.get('cargo')}")
    print_info(f"  Email: {candidate.get('email')}")
    print_info(f"  Status: {candidate.get('status')} ({candidate.get('status_label')})")
    print_info(f"  Value: R$ {candidate.get('value')}")
    
    print_pass(f"Retrieved candidate detail successfully")
    return True

# ============================================================================
# TEST 4: GET /api/projects/concurso-ibge/concurso/settings - Get settings
# ============================================================================
def test_get_settings():
    print_test(4, "GET /api/projects/concurso-ibge/concurso/settings - Get concurso settings")
    
    headers = {"Authorization": f"Bearer {TOKEN}"}
    response = requests.get(
        f"{BASE_URL}/projects/concurso-ibge/concurso/settings",
        headers=headers,
        timeout=10
    )
    
    print_info(f"Status: {response.status_code}")
    
    if response.status_code != 200:
        print_fail(f"Request failed with status {response.status_code}")
        print_info(f"Response: {response.text}")
        return False
    
    settings = response.json()
    
    if not isinstance(settings, dict):
        print_fail(f"Expected dict, got {type(settings)}")
        return False
    
    # Check required fields
    required_fields = ["pix_key", "pix_beneficiario", "pix_cidade", 
                      "telegram_bot_token", "telegram_chat_id", "telegram_enabled"]
    
    missing = [f for f in required_fields if f not in settings]
    if missing:
        print_fail(f"Missing fields: {missing}")
        return False
    
    print_info(f"Settings retrieved:")
    print_info(f"  PIX Key: {settings.get('pix_key') or '(empty)'}")
    print_info(f"  PIX Beneficiário: {settings.get('pix_beneficiario') or '(empty)'}")
    print_info(f"  PIX Cidade: {settings.get('pix_cidade') or '(empty)'}")
    print_info(f"  Telegram Bot Token: {settings.get('telegram_bot_token') or '(empty)'}")
    print_info(f"  Telegram Chat ID: {settings.get('telegram_chat_id') or '(empty)'}")
    print_info(f"  Telegram Enabled: {settings.get('telegram_enabled')}")
    
    print_pass(f"Settings retrieved with all required fields")
    return True

# ============================================================================
# TEST 5: PUT /api/projects/concurso-ibge/concurso/settings - Save settings
# ============================================================================
def test_save_settings():
    print_test(5, "PUT /api/projects/concurso-ibge/concurso/settings - Save settings")
    
    headers = {"Authorization": f"Bearer {TOKEN}"}
    
    test_settings = {
        "pix_key": "test-pix-key",
        "pix_beneficiario": "IBGE 2026",
        "pix_cidade": "Brasilia",
        "telegram_bot_token": "",
        "telegram_chat_id": "",
        "telegram_enabled": False
    }
    
    response = requests.put(
        f"{BASE_URL}/projects/concurso-ibge/concurso/settings",
        headers=headers,
        json=test_settings,
        timeout=10
    )
    
    print_info(f"Status: {response.status_code}")
    
    if response.status_code != 200:
        print_fail(f"Request failed with status {response.status_code}")
        print_info(f"Response: {response.text}")
        return False
    
    result = response.json()
    
    if not result.get("ok"):
        print_fail(f"Save failed: {result}")
        return False
    
    print_pass(f"Settings saved successfully")
    
    # Verify settings were saved by reading them back
    print_info("Verifying saved settings...")
    response = requests.get(
        f"{BASE_URL}/projects/concurso-ibge/concurso/settings",
        headers=headers,
        timeout=10
    )
    
    if response.status_code != 200:
        print_fail(f"Verification failed with status {response.status_code}")
        return False
    
    saved_settings = response.json()
    
    if saved_settings.get("pix_key") != test_settings["pix_key"]:
        print_fail(f"PIX key mismatch: expected '{test_settings['pix_key']}', got '{saved_settings.get('pix_key')}'")
        return False
    
    if saved_settings.get("pix_beneficiario") != test_settings["pix_beneficiario"]:
        print_fail(f"PIX beneficiário mismatch")
        return False
    
    if saved_settings.get("pix_cidade") != test_settings["pix_cidade"]:
        print_fail(f"PIX cidade mismatch")
        return False
    
    print_info(f"Verified: PIX Key = {saved_settings.get('pix_key')}")
    print_info(f"Verified: PIX Beneficiário = {saved_settings.get('pix_beneficiario')}")
    print_info(f"Verified: PIX Cidade = {saved_settings.get('pix_cidade')}")
    
    print_pass(f"Settings saved and verified successfully")
    return True

# ============================================================================
# TEST 6: GET /api/projects/concurso-ibge/concurso/documents - List documents
# ============================================================================
def test_list_documents():
    print_test(6, "GET /api/projects/concurso-ibge/concurso/documents - List candidates with documents")
    
    headers = {"Authorization": f"Bearer {TOKEN}"}
    response = requests.get(
        f"{BASE_URL}/projects/concurso-ibge/concurso/documents",
        headers=headers,
        timeout=10
    )
    
    print_info(f"Status: {response.status_code}")
    
    if response.status_code != 200:
        print_fail(f"Request failed with status {response.status_code}")
        print_info(f"Response: {response.text}")
        return False
    
    documents = response.json()
    
    if not isinstance(documents, list):
        print_fail(f"Expected list, got {type(documents)}")
        return False
    
    print_info(f"Found {len(documents)} candidates with documents")
    
    # Check that returned candidates have doc_type set
    if len(documents) > 0:
        for i, doc in enumerate(documents[:3]):  # Check first 3
            if not doc.get("doc_type"):
                print_fail(f"Candidate {i+1} has no doc_type set")
                return False
            
            print_info(f"  Candidate {i+1}: {doc.get('name')} - Doc Type: {doc.get('doc_type')}")
            if doc.get("doc_frente_url"):
                print_info(f"    Frente URL: {doc.get('doc_frente_url')[:50]}...")
            if doc.get("doc_verso_url"):
                print_info(f"    Verso URL: {doc.get('doc_verso_url')[:50]}...")
    
    print_pass(f"Documents endpoint working, returned {len(documents)} candidates with doc_type")
    return True

# ============================================================================
# TEST 7: GET /api/projects/concurso-ibge/concurso/dashboard - Dashboard data
# ============================================================================
def test_dashboard():
    print_test(7, "GET /api/projects/concurso-ibge/concurso/dashboard - Get dashboard KPIs")
    
    headers = {"Authorization": f"Bearer {TOKEN}"}
    response = requests.get(
        f"{BASE_URL}/projects/concurso-ibge/concurso/dashboard",
        headers=headers,
        timeout=10
    )
    
    print_info(f"Status: {response.status_code}")
    
    if response.status_code != 200:
        print_fail(f"Request failed with status {response.status_code}")
        print_info(f"Response: {response.text}")
        return False
    
    dashboard = response.json()
    
    if not isinstance(dashboard, dict):
        print_fail(f"Expected dict, got {type(dashboard)}")
        return False
    
    # Check required fields
    required_fields = ["acessos", "inscricoes", "valor_total", "funnel", "conversions"]
    
    missing = [f for f in required_fields if f not in dashboard]
    if missing:
        print_fail(f"Missing fields: {missing}")
        return False
    
    print_info(f"Dashboard KPIs:")
    print_info(f"  Acessos: {dashboard.get('acessos')}")
    print_info(f"  Inscrições: {dashboard.get('inscricoes')}")
    print_info(f"  Valor Total: R$ {dashboard.get('valor_total')}")
    
    # Check funnel
    funnel = dashboard.get("funnel", [])
    if not isinstance(funnel, list):
        print_fail(f"Funnel should be a list")
        return False
    
    print_info(f"  Funnel stages: {len(funnel)}")
    for stage in funnel:
        print_info(f"    - {stage.get('label')}: {stage.get('count')}")
    
    # Check conversions
    conversions = dashboard.get("conversions", {})
    if not isinstance(conversions, dict):
        print_fail(f"Conversions should be a dict")
        return False
    
    print_info(f"  Conversions:")
    print_info(f"    - Inscrição → PIX: {conversions.get('insc_pix')}%")
    print_info(f"    - PIX → Baixado: {conversions.get('pix_baixado')}%")
    print_info(f"    - Geral: {conversions.get('geral')}%")
    
    print_pass(f"Dashboard data retrieved successfully")
    return True

# ============================================================================
# TEST 8: GET /api/projects/projeto-1 - Verify operador project still works
# ============================================================================
def test_operador_project():
    print_test(8, "GET /api/projects/projeto-1 - Verify operador project still works (no regression)")
    
    headers = {"Authorization": f"Bearer {TOKEN}"}
    response = requests.get(
        f"{BASE_URL}/projects/projeto-1",
        headers=headers,
        timeout=10
    )
    
    print_info(f"Status: {response.status_code}")
    
    if response.status_code != 200:
        print_fail(f"Request failed with status {response.status_code}")
        print_info(f"Response: {response.text}")
        return False
    
    project = response.json()
    
    if not isinstance(project, dict):
        print_fail(f"Expected dict, got {type(project)}")
        return False
    
    # Check basic fields
    if project.get("slug") != "projeto-1":
        print_fail(f"Expected slug 'projeto-1', got '{project.get('slug')}'")
        return False
    
    if project.get("template") != "operador":
        print_fail(f"Expected template 'operador', got '{project.get('template')}'")
        return False
    
    print_info(f"Project: {project.get('name')}")
    print_info(f"  Slug: {project.get('slug')}")
    print_info(f"  Template: {project.get('template')}")
    print_info(f"  Status: {project.get('status')}")
    print_info(f"  Tagline: {project.get('tagline')}")
    
    print_pass(f"Operador project working correctly, no regression")
    return True

# ============================================================================
# Main execution
# ============================================================================
if __name__ == "__main__":
    print("\n" + "="*80)
    print("DONAS API PANEL - NEW CONCURSO ENDPOINTS TEST")
    print("Testing review request requirements")
    print("="*80)
    
    TOKEN = None
    CANDIDATE_ID = None
    
    # Run all tests
    tests = [
        test_login,
        test_list_candidates,
        test_get_candidate_detail,
        test_get_settings,
        test_save_settings,
        test_list_documents,
        test_dashboard,
        test_operador_project,
    ]
    
    for test in tests:
        run_test(test)
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    print(f"Total tests: {test_count}")
    print(f"✅ Passed: {pass_count}")
    print(f"❌ Failed: {fail_count}")
    print(f"Success rate: {pass_count/test_count*100:.1f}%")
    print("="*80)
    
    if fail_count > 0:
        print("\n❌ SOME TESTS FAILED")
        sys.exit(1)
    else:
        print("\n✅ ALL TESTS PASSED")
        sys.exit(0)
