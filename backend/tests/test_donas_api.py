# Regression tests for Donas API Panel: auth, projects hub (CRUD/RBAC/access), credentials, activity, domains(project_ids), settings, change-password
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


def _tok(cred):
    r = login(*cred)
    if r.status_code != 200:
        pytest.skip(f"{cred[0]} login failed")
    return r.json()


@pytest.fixture(scope="module")
def master():
    return hdr(_tok(MASTER)["token"])


@pytest.fixture(scope="module")
def web():
    d = _tok(WEB)
    return hdr(d["token"]), d["user"]["id"]


@pytest.fixture(scope="module")
def marcola():
    d = _tok(MARCOLA)
    return hdr(d["token"]), d["user"]["id"]


@pytest.fixture(scope="module")
def projects(master):
    return {p["slug"]: p for p in requests.get(f"{BASE_URL}/api/projects", headers=master).json()}


@pytest.fixture
def temp_project(master, marcola):
    """TEST_ project with only marcola as member; deleted after test."""
    name = f"TEST_{uuid.uuid4().hex[:6]}"
    r = requests.post(f"{BASE_URL}/api/projects", headers=master,
                      json={"name": name, "tagline": "t", "color": "#10B981", "member_ids": [marcola[1]]})
    assert r.status_code == 200, r.text
    p = r.json()
    yield p
    requests.delete(f"{BASE_URL}/api/projects/{p['slug']}", headers=master)


# Auth regression
class TestAuth:
    def test_login_email_and_username(self):
        r = login(*MASTER)
        assert r.status_code == 200 and r.json()["user"]["role"] == "master"
        assert login("donas", MASTER[1]).status_code == 200
        assert login("DONAS@gmail.com", MASTER[1]).status_code == 200

    @pytest.mark.parametrize("cred", [WEB, MARCOLA])
    def test_login_operators(self, cred):
        r = login(*cred)
        assert r.status_code == 200 and r.json()["user"]["role"] == "operador"

    def test_login_wrong(self):
        assert login("web", "wrong").status_code == 401

    def test_requires_token(self):
        for p in ["/api/auth/me", "/api/domains", "/api/settings", "/api/users", "/api/projects", "/api/activity",
                  "/api/projects/projeto-1", "/api/projects/projeto-1/credentials"]:
            assert requests.get(f"{BASE_URL}{p}").status_code == 401, p


# Projects listing / seed
class TestProjectsList:
    def test_seeded(self, projects):
        assert "projeto-1" in projects and "projeto-2" in projects
        for s in ("projeto-1", "projeto-2"):
            p = projects[s]
            for k in ("credentials_count", "domains_count", "domains_active", "member_ids", "color", "status"):
                assert k in p
            assert "credentials" not in p and "_id" not in p
            assert p["domains_active"] <= p["domains_count"]

    def test_get_by_slug(self, master):
        r = requests.get(f"{BASE_URL}/api/projects/projeto-1", headers=master)
        assert r.status_code == 200 and r.json()["name"] == "Projeto 1"
        assert requests.get(f"{BASE_URL}/api/projects/nao-existe", headers=master).status_code == 404


# Project CRUD + RBAC
class TestProjectCRUD:
    def test_create_update_delete(self, master, web, marcola):
        name = f"TEST_Proj{uuid.uuid4().hex[:5]}"
        r = requests.post(f"{BASE_URL}/api/projects", headers=master,
                          json={"name": name, "description": "d", "color": "#EC4899", "image": "city", "status": "Pausado",
                                "member_ids": [web[1], "bogus"]})
        assert r.status_code == 200, r.text
        p = r.json()
        slug = p["slug"]
        try:
            assert slug == name.lower().replace("_", "-") and p["member_ids"] == [web[1]] and p["status"] == "Pausado"
            # duplicate case-insensitive
            assert requests.post(f"{BASE_URL}/api/projects", headers=master, json={"name": name.upper()}).status_code == 409
            # operator forbidden
            assert requests.post(f"{BASE_URL}/api/projects", headers=web[0], json={"name": "TEST_x_op"}).status_code == 403
            assert requests.put(f"{BASE_URL}/api/projects/{slug}", headers=web[0], json={"name": name}).status_code == 403
            assert requests.delete(f"{BASE_URL}/api/projects/{slug}", headers=web[0]).status_code == 403
            # update
            u = requests.put(f"{BASE_URL}/api/projects/{slug}", headers=master,
                             json={"name": name, "tagline": "upd", "color": "#10B981", "status": "Ativo", "member_ids": [marcola[1]]})
            assert u.status_code == 200 and u.json()["tagline"] == "upd"
            g = requests.get(f"{BASE_URL}/api/projects/{slug}", headers=master).json()
            assert g["member_ids"] == [marcola[1]] and g["color"] == "#10B981"
            # rename clash with Projeto 1
            assert requests.put(f"{BASE_URL}/api/projects/{slug}", headers=master, json={"name": "projeto 1"}).status_code == 409
            # web lost access
            assert requests.get(f"{BASE_URL}/api/projects/{slug}", headers=web[0]).status_code == 404
            assert requests.get(f"{BASE_URL}/api/projects/{slug}", headers=marcola[0]).status_code == 200
        finally:
            d = requests.delete(f"{BASE_URL}/api/projects/{slug}", headers=master)
        assert d.status_code == 200
        assert requests.get(f"{BASE_URL}/api/projects/{slug}", headers=master).status_code == 404

    def test_validation(self, master):
        assert requests.post(f"{BASE_URL}/api/projects", headers=master, json={"name": "x"}).status_code == 422
        assert requests.post(f"{BASE_URL}/api/projects", headers=master, json={"name": "TEST_badcolor", "color": "red"}).status_code == 422
        assert requests.post(f"{BASE_URL}/api/projects", headers=master, json={"name": "TEST_badst", "status": "X"}).status_code == 422

    def test_delete_pulls_domain_links(self, master, temp_project, projects):
        dn = f"test-{uuid.uuid4().hex[:6]}.donas.com.br"
        r = requests.post(f"{BASE_URL}/api/domains", headers=master,
                          json={"name": dn, "project_ids": [temp_project["id"], projects["projeto-1"]["id"]]})
        assert r.status_code == 200, r.text
        did = r.json()["id"]
        try:
            assert requests.get(f"{BASE_URL}/api/projects/{temp_project['slug']}", headers=master).json()["domains_count"] == 1
            assert requests.delete(f"{BASE_URL}/api/projects/{temp_project['slug']}", headers=master).status_code == 200
            d = [x for x in requests.get(f"{BASE_URL}/api/domains", headers=master).json() if x["id"] == did][0]
            assert d["project_ids"] == [projects["projeto-1"]["id"]]
        finally:
            requests.delete(f"{BASE_URL}/api/domains/{did}", headers=master)


# Access control
class TestAccess:
    def test_operator_isolated(self, master, web, marcola, temp_project):
        slug, pid = temp_project["slug"], temp_project["id"]
        web_slugs = {p["slug"] for p in requests.get(f"{BASE_URL}/api/projects", headers=web[0]).json()}
        assert slug not in web_slugs
        mar_slugs = {p["slug"] for p in requests.get(f"{BASE_URL}/api/projects", headers=marcola[0]).json()}
        assert slug in mar_slugs
        master_slugs = {p["slug"] for p in requests.get(f"{BASE_URL}/api/projects", headers=master).json()}
        assert slug in master_slugs and {"projeto-1", "projeto-2"} <= master_slugs
        for path in [f"/api/projects/{slug}", f"/api/projects/{slug}/credentials", f"/api/activity?project={slug}",
                     f"/api/domains?project={slug}", f"/api/projects/{pid}"]:
            assert requests.get(f"{BASE_URL}{path}", headers=web[0]).status_code == 404, path

    def test_domain_scope(self, master, web, temp_project):
        dn = f"test-{uuid.uuid4().hex[:6]}.donas.com.br"
        r = requests.post(f"{BASE_URL}/api/domains", headers=master, json={"name": dn, "project_ids": [temp_project["id"]]})
        did = r.json()["id"]
        try:
            assert all(x["id"] != did for x in requests.get(f"{BASE_URL}/api/domains", headers=web[0]).json())
            assert requests.delete(f"{BASE_URL}/api/domains/{did}", headers=web[0]).status_code == 404
            assert requests.put(f"{BASE_URL}/api/domains/{did}", headers=web[0], json={"name": dn}).status_code == 404
            # operator cannot link to inaccessible project
            r2 = requests.post(f"{BASE_URL}/api/domains", headers=web[0], json={"name": "test-x" + dn, "project_ids": [temp_project["id"]]})
            assert r2.status_code == 400
        finally:
            requests.delete(f"{BASE_URL}/api/domains/{did}", headers=master)

    def test_activity_scoped(self, web, temp_project):
        acts = requests.get(f"{BASE_URL}/api/activity?limit=100", headers=web[0]).json()
        assert all(temp_project["id"] not in a["project_ids"] for a in acts)


# Credentials
class TestCredentials:
    def test_masked_list(self, master, web):
        for h in (master, web[0]):
            r = requests.get(f"{BASE_URL}/api/projects/projeto-1/credentials", headers=h)
            assert r.status_code == 200 and len(r.json()) >= 1
            for c in r.json():
                assert "value" not in c and "•" in c["masked"]

    def test_crud_and_reveal(self, master, web, temp_project):
        base = f"{BASE_URL}/api/projects/{temp_project['slug']}/credentials"
        assert requests.post(base, headers=master, json={"label": "  ", "value": "x"}).status_code == 422
        assert requests.post(base, headers=master, json={"label": "L", "value": ""}).status_code == 422
        assert requests.post(base, headers=master, json={"label": "L", "value": "x", "kind": "Bad"}).status_code == 422
        secret = "sk_live_TEST_1234567890abcdef"
        r = requests.post(base, headers=master, json={"label": "TEST_key", "kind": "Chave", "value": secret})
        assert r.status_code == 200, r.text
        c = r.json()
        assert "value" not in c and secret not in c["masked"] and c["masked"] == "•" * 8  # Chave: fully masked
        cid = c["id"]
        lst = requests.get(base, headers=master).json()
        assert any(x["id"] == cid for x in lst)
        assert requests.get(f"{base}/{cid}/reveal", headers=master).json()["value"] == secret
        acts = requests.get(f"{BASE_URL}/api/activity?project={temp_project['slug']}", headers=master).json()
        assert any("visualizada" in a["message"] for a in acts) and any("adicionada" in a["message"] for a in acts)
        assert requests.get(f"{base}/nope/reveal", headers=master).status_code == 404
        u = requests.put(f"{base}/{cid}", headers=master, json={"label": "TEST_key2", "kind": "Token", "value": "newvalue123456"})
        assert u.status_code == 200 and u.json()["label"] == "TEST_key2"
        assert requests.get(f"{base}/{cid}/reveal", headers=master).json()["value"] == "newvalue123456"
        assert requests.put(f"{base}/nope", headers=master, json={"label": "a", "value": "b"}).status_code == 404
        assert requests.delete(f"{base}/{cid}", headers=master).status_code == 200
        assert requests.delete(f"{base}/{cid}", headers=master).status_code == 404

    def test_operator_forbidden_writes_but_can_reveal(self, master, web, projects):
        base = f"{BASE_URL}/api/projects/projeto-1/credentials"
        cid = requests.get(base, headers=master).json()[0]["id"]
        assert requests.post(base, headers=web[0], json={"label": "TEST_x", "value": "y"}).status_code == 403
        assert requests.put(f"{base}/{cid}", headers=web[0], json={"label": "TEST_x", "value": "y"}).status_code == 403
        assert requests.delete(f"{base}/{cid}", headers=web[0]).status_code == 403
        r = requests.get(f"{base}/{cid}/reveal", headers=web[0])
        assert r.status_code == 200 and r.json()["value"]


# Domains with project_ids
class TestDomains:
    def test_crud_flow(self, master, projects):
        p1, p2 = projects["projeto-1"]["id"], projects["projeto-2"]["id"]
        name = f"test-{uuid.uuid4().hex[:6]}.donas.com.br"
        r = requests.post(f"{BASE_URL}/api/domains", headers=master, json={"name": name.upper(), "project_ids": [p1, p1], "notes": "TEST_"})
        assert r.status_code == 200, r.text
        d = r.json()
        did = d["id"]
        try:
            assert d["name"] == name and d["project_ids"] == [p1] and "integration" not in d
            assert any(x["id"] == did for x in requests.get(f"{BASE_URL}/api/domains?project=projeto-1", headers=master).json())
            assert all(x["id"] != did for x in requests.get(f"{BASE_URL}/api/domains?project=projeto-2", headers=master).json())
            assert requests.post(f"{BASE_URL}/api/domains", headers=master, json={"name": name}).status_code == 409
            assert requests.post(f"{BASE_URL}/api/domains", headers=master, json={"name": "test-z" + name, "project_ids": ["000000000000000000000000"]}).status_code == 400
            u = requests.put(f"{BASE_URL}/api/domains/{did}", headers=master, json={"name": name, "environment": "Homologação", "project_ids": [p2], "ssl": False, "active": False})
            assert u.status_code == 200 and u.json()["project_ids"] == [p2]
            assert requests.put(f"{BASE_URL}/api/domains/{did}", headers=master, json={"name": name, "project_ids": ["bad"]}).status_code == 400
            assert requests.put(f"{BASE_URL}/api/domains/{did}", headers=master, json={"name": "api.donas.com.br"}).status_code == 409
        finally:
            assert requests.delete(f"{BASE_URL}/api/domains/{did}", headers=master).status_code == 200
        assert requests.delete(f"{BASE_URL}/api/domains/{did}", headers=master).status_code == 404

    def test_operator_keeps_hidden_links(self, master, web, projects, temp_project):
        p1 = projects["projeto-1"]["id"]
        name = f"test-{uuid.uuid4().hex[:6]}.donas.com.br"
        did = requests.post(f"{BASE_URL}/api/domains", headers=master, json={"name": name, "project_ids": [p1, temp_project["id"]]}).json()["id"]
        try:
            u = requests.put(f"{BASE_URL}/api/domains/{did}", headers=web[0], json={"name": name, "project_ids": []})
            assert u.status_code == 200
            assert u.json()["project_ids"] == [temp_project["id"]]
        finally:
            requests.delete(f"{BASE_URL}/api/domains/{did}", headers=master)

    def test_operator_crud_unlinked(self, web):
        r = requests.post(f"{BASE_URL}/api/domains", headers=web[0], json={"name": f"test-op-{uuid.uuid4().hex[:5]}.com"})
        assert r.status_code == 200 and r.json()["project_ids"] == []
        assert requests.delete(f"{BASE_URL}/api/domains/{r.json()['id']}", headers=web[0]).status_code == 200


# Settings + password
class TestSettingsPassword:
    def test_settings_rbac(self, master, web):
        s = requests.get(f"{BASE_URL}/api/settings", headers=web[0])
        assert s.status_code == 200
        assert requests.put(f"{BASE_URL}/api/settings", headers=web[0], json=s.json()).status_code == 403
        assert requests.put(f"{BASE_URL}/api/settings", headers=master, json=s.json()).status_code == 200

    def test_change_and_restore(self):
        h = hdr(login(*MARCOLA).json()["token"])
        assert requests.post(f"{BASE_URL}/api/auth/change-password", headers=h, json={"current_password": "nope", "new_password": "Temp12345!"}).status_code == 400
        assert requests.post(f"{BASE_URL}/api/auth/change-password", headers=h, json={"current_password": MARCOLA[1], "new_password": "Temp12345!"}).status_code == 200
        try:
            assert login("marcola", "Temp12345!").status_code == 200
        finally:
            assert requests.post(f"{BASE_URL}/api/auth/change-password", headers=h, json={"current_password": "Temp12345!", "new_password": MARCOLA[1]}).status_code == 200
        assert login(*MARCOLA).status_code == 200
