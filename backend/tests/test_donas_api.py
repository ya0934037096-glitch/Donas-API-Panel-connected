# Regression tests for Donas API Panel: auth, domains CRUD, settings RBAC, users, change-password
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
MASTER = ("donas@gmail.com", "Ads102030@@")
WEB = ("web", "Seinao10@@")
MARCOLA = ("marcola", "Seinao10@@")


def login(ident, pwd):
    return requests.post(f"{BASE_URL}/api/auth/login", json={"identifier": ident, "password": pwd})


def hdr(tok):
    return {"Authorization": f"Bearer {tok}"}


@pytest.fixture(scope="module")
def master_token():
    r = login(*MASTER)
    if r.status_code != 200:
        pytest.skip("master login failed")
    return r.json()["token"]


@pytest.fixture(scope="module")
def web_token():
    r = login(*WEB)
    if r.status_code != 200:
        pytest.skip("web login failed")
    return r.json()["token"]


# Auth
class TestAuth:
    def test_login_master_email(self):
        r = login(*MASTER)
        assert r.status_code == 200
        d = r.json()
        assert d["user"]["role"] == "master" and d["user"]["username"] == "donas"
        assert "password_hash" not in d["user"]

    def test_login_master_email_uppercase(self):
        assert login("DONAS@gmail.com", MASTER[1]).status_code == 200

    def test_login_master_username(self):
        assert login("donas", MASTER[1]).status_code == 200

    @pytest.mark.parametrize("cred", [WEB, MARCOLA])
    def test_login_operators(self, cred):
        r = login(*cred)
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "operador"
        assert r.json()["user"]["username"] == cred[0]

    def test_login_wrong_password(self):
        r = login("web", "wrong")
        assert r.status_code == 401
        assert "detail" in r.json()

    def test_login_unknown_user(self):
        assert login("nobody_x", "x").status_code == 401

    def test_me(self, master_token):
        r = requests.get(f"{BASE_URL}/api/auth/me", headers=hdr(master_token))
        assert r.status_code == 200 and r.json()["email"] == "donas@gmail.com"

    @pytest.mark.parametrize("method,path", [
        ("get", "/api/auth/me"), ("get", "/api/domains"), ("post", "/api/domains"),
        ("put", "/api/domains/000000000000000000000000"), ("delete", "/api/domains/000000000000000000000000"),
        ("get", "/api/settings"), ("put", "/api/settings"), ("get", "/api/users"),
        ("post", "/api/auth/change-password"),
    ])
    def test_requires_token(self, method, path):
        r = getattr(requests, method)(f"{BASE_URL}{path}", json={})
        assert r.status_code in (401, 422), f"{method} {path} -> {r.status_code}"
        r2 = getattr(requests, method)(f"{BASE_URL}{path}", json={}, headers={"Authorization": "Bearer garbage"})
        assert r2.status_code in (401, 422)

    def test_requires_token_strict_no_body(self):
        # GET endpoints must be exactly 401 without token
        for p in ["/api/auth/me", "/api/domains", "/api/settings", "/api/users"]:
            assert requests.get(f"{BASE_URL}{p}").status_code == 401


# Domains CRUD
class TestDomains:
    def test_crud_flow(self, master_token):
        h = hdr(master_token)
        name = f"test-{uuid.uuid4().hex[:6]}.donas.com.br"
        r = requests.post(f"{BASE_URL}/api/domains", headers=h, json={"name": name.upper(), "integration": "PDAX", "notes": "TEST_"})
        assert r.status_code == 200, r.text
        d = r.json()
        did = d["id"]
        try:
            assert d["name"] == name and d["integration"] == "PDAX" and "_id" not in d
            lst = requests.get(f"{BASE_URL}/api/domains", headers=h).json()
            assert any(x["id"] == did for x in lst)
            # duplicate
            dup = requests.post(f"{BASE_URL}/api/domains", headers=h, json={"name": name})
            assert dup.status_code == 409
            # update
            u = requests.put(f"{BASE_URL}/api/domains/{did}", headers=h, json={"name": name, "environment": "Homologação", "integration": "BLING", "ssl": False, "active": False, "notes": "TEST_upd"})
            assert u.status_code == 200 and u.json()["integration"] == "BLING" and u.json()["ssl"] is False
            lst = requests.get(f"{BASE_URL}/api/domains", headers=h).json()
            got = [x for x in lst if x["id"] == did][0]
            assert got["environment"] == "Homologação" and got["notes"] == "TEST_upd"
            # rename to clash with seed
            c = requests.put(f"{BASE_URL}/api/domains/{did}", headers=h, json={"name": "api.donas.com.br"})
            assert c.status_code == 409
        finally:
            dl = requests.delete(f"{BASE_URL}/api/domains/{did}", headers=h)
            assert dl.status_code == 200
        assert requests.delete(f"{BASE_URL}/api/domains/{did}", headers=h).status_code == 404

    def test_invalid_payloads(self, master_token):
        h = hdr(master_token)
        assert requests.post(f"{BASE_URL}/api/domains", headers=h, json={"name": "ab"}).status_code == 422
        assert requests.post(f"{BASE_URL}/api/domains", headers=h, json={"name": "abc.com", "integration": "X"}).status_code == 422
        assert requests.put(f"{BASE_URL}/api/domains/badid", headers=h, json={"name": "abc.com"}).status_code == 404

    def test_whitespace_name_rejected(self, master_token):
        h = hdr(master_token)
        r = requests.post(f"{BASE_URL}/api/domains", headers=h, json={"name": "     "})
        if r.status_code == 200:
            requests.delete(f"{BASE_URL}/api/domains/{r.json()['id']}", headers=h)
        assert r.status_code in (400, 422), f"whitespace domain accepted: {r.text}"

    def test_operator_can_crud(self, web_token):
        h = hdr(web_token)
        r = requests.post(f"{BASE_URL}/api/domains", headers=h, json={"name": f"test-op-{uuid.uuid4().hex[:5]}.com"})
        assert r.status_code == 200
        assert requests.delete(f"{BASE_URL}/api/domains/{r.json()['id']}", headers=h).status_code == 200


# Settings / users
class TestSettings:
    def test_get_settings(self, web_token):
        r = requests.get(f"{BASE_URL}/api/settings", headers=hdr(web_token))
        assert r.status_code == 200 and "panel_name" in r.json()

    def test_operator_put_forbidden(self, web_token):
        s = requests.get(f"{BASE_URL}/api/settings", headers=hdr(web_token)).json()
        r = requests.put(f"{BASE_URL}/api/settings", headers=hdr(web_token), json=s)
        assert r.status_code == 403

    def test_master_put_roundtrip(self, master_token):
        h = hdr(master_token)
        orig = requests.get(f"{BASE_URL}/api/settings", headers=h).json()
        try:
            r = requests.put(f"{BASE_URL}/api/settings", headers=h, json={**orig, "pdax_webhook": "https://test.example/pdax"})
            assert r.status_code == 200
            assert requests.get(f"{BASE_URL}/api/settings", headers=h).json()["pdax_webhook"] == "https://test.example/pdax"
        finally:
            requests.put(f"{BASE_URL}/api/settings", headers=h, json=orig)

    def test_users_list(self, web_token):
        r = requests.get(f"{BASE_URL}/api/users", headers=hdr(web_token))
        assert r.status_code == 200
        names = {u["username"] for u in r.json()}
        assert {"donas", "web", "marcola"} <= names
        assert all("password_hash" not in u for u in r.json())


# Change password (marcola, restored)
class TestChangePassword:
    def test_change_and_restore(self):
        tok = login(*MARCOLA).json()["token"]
        h = hdr(tok)
        bad = requests.post(f"{BASE_URL}/api/auth/change-password", headers=h, json={"current_password": "nope", "new_password": "Temp12345!"})
        assert bad.status_code == 400
        short = requests.post(f"{BASE_URL}/api/auth/change-password", headers=h, json={"current_password": MARCOLA[1], "new_password": "short"})
        assert short.status_code == 422
        r = requests.post(f"{BASE_URL}/api/auth/change-password", headers=h, json={"current_password": MARCOLA[1], "new_password": "Temp12345!"})
        assert r.status_code == 200
        try:
            assert login("marcola", "Temp12345!").status_code == 200
            assert login(*MARCOLA).status_code == 401
        finally:
            back = requests.post(f"{BASE_URL}/api/auth/change-password", headers=h, json={"current_password": "Temp12345!", "new_password": MARCOLA[1]})
            assert back.status_code == 200
        assert login(*MARCOLA).status_code == 200
