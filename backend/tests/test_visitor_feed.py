"""
Test suite for Visitor Feed and Tracking API endpoints
Tests the new visitor feed functionality for the project page
"""
import os
import pytest
import requests
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestVisitorFeedAPI:
    """Tests for the visitor feed and tracking API endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as master
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "identifier": "donas",
            "password": "Ads102030@@"
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        token = response.json().get("token")
        self.session.headers.update({"Authorization": f"Bearer {token}"})
        self.test_session_ids = []
        yield
        # Cleanup test sessions
        for sid in self.test_session_ids:
            try:
                # Sessions are cleaned up automatically or we can leave them
                pass
            except Exception:
                pass
    
    # --- Tracking API Tests (Public endpoints) ---
    
    def test_track_session_visit(self):
        """Test POST /api/track/{slug}/session with visit event"""
        session_id = f"TEST_session_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        response = requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit",
            "country": "Brazil",
            "country_code": "BR",
            "city": "São Paulo",
            "region": "São Paulo",
            "device": "desktop",
            "os": "windows",
            "browser": "chrome",
            "path": "/test-page",
            "stage": "aguardando",
            "tags": ["TEST"],
            "name": "Test User",
            "referrer": "https://google.com",
            "language": "pt-BR",
            "screen": "1920x1080"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert data["blocked"] == False
        assert data["state"] == "online"
        print(f"✓ Track session visit: {session_id}")
    
    def test_track_session_heartbeat(self):
        """Test POST /api/track/{slug}/session with heartbeat event"""
        session_id = f"TEST_session_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        # First create session
        requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit",
            "country": "Brazil",
            "country_code": "BR"
        })
        
        # Send heartbeat
        response = requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "heartbeat"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert data["state"] == "online"
        print(f"✓ Track session heartbeat: {session_id}")
    
    def test_track_session_away(self):
        """Test POST /api/track/{slug}/session with away event"""
        session_id = f"TEST_session_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        # First create session
        requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit"
        })
        
        # Send away event
        response = requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "away"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert data["state"] == "away"
        print(f"✓ Track session away: {session_id}")
    
    def test_track_session_leave(self):
        """Test POST /api/track/{slug}/session with leave event"""
        session_id = f"TEST_session_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        # First create session
        requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit"
        })
        
        # Send leave event
        response = requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "leave"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert data["state"] == "offline"
        print(f"✓ Track session leave: {session_id}")
    
    def test_track_click(self):
        """Test POST /api/track/{slug}/click"""
        session_id = f"TEST_session_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        # First create session
        requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit"
        })
        
        # Track click
        response = requests.post(f"{BASE_URL}/api/track/projeto-1/click", json={
            "session_id": session_id,
            "path": "/test-page",
            "element": "Submit Button"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert data["blocked"] == False
        assert "id" in data
        print(f"✓ Track click: {data['id']}")
    
    def test_track_data(self):
        """Test POST /api/track/{slug}/data"""
        session_id = f"TEST_session_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        # First create session
        requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit"
        })
        
        # Track data
        response = requests.post(f"{BASE_URL}/api/track/projeto-1/data", json={
            "session_id": session_id,
            "path": "/contact",
            "fields": {
                "name": "Test User",
                "email": "test@example.com"
            }
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert data["blocked"] == False
        assert "id" in data
        print(f"✓ Track data: {data['id']}")
    
    def test_track_status(self):
        """Test GET /api/track/{slug}/status"""
        session_id = f"TEST_session_{uuid.uuid4().hex[:8]}"
        
        response = requests.get(f"{BASE_URL}/api/track/projeto-1/status", params={
            "session_id": session_id
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert data["blocked"] == False
        print(f"✓ Track status check passed")
    
    def test_track_invalid_project(self):
        """Test tracking on non-existent project returns 404"""
        response = requests.post(f"{BASE_URL}/api/track/non-existent-project/session", json={
            "session_id": "test-session",
            "event": "visit"
        })
        
        assert response.status_code == 404
        print(f"✓ Invalid project returns 404")
    
    # --- Feed API Tests (Authenticated endpoints) ---
    
    def test_get_feed(self):
        """Test GET /api/projects/{slug}/feed returns visitor list"""
        response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/feed")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        if len(data) > 0:
            visitor = data[0]
            # Check required fields
            assert "session_id" in visitor
            assert "short_id" in visitor
            assert "ip" in visitor
            assert "country" in visitor
            assert "country_code" in visitor
            assert "city" in visitor
            assert "device" in visitor
            assert "os" in visitor
            assert "browser" in visitor
            assert "state" in visitor
            assert "first_seen" in visitor
            assert "last_seen" in visitor
            assert "stage" in visitor
            assert "tags" in visitor
            assert "clicks" in visitor
            assert "data" in visitor
            print(f"✓ Feed returned {len(data)} visitors with all required fields")
        else:
            print(f"✓ Feed returned empty list (no visitors)")
    
    def test_get_live_summary(self):
        """Test GET /api/projects/{slug}/live returns live summary"""
        response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/live")
        
        assert response.status_code == 200
        data = response.json()
        
        # Check required fields
        assert "online" in data
        assert "away" in data
        assert "offline" in data
        assert "clicks" in data
        assert "data" in data
        assert "wallets" in data
        assert "blocked_ips" in data
        assert "total_visitors" in data
        assert "access" in data
        
        # Verify counts are integers
        assert isinstance(data["online"], int)
        assert isinstance(data["away"], int)
        assert isinstance(data["offline"], int)
        assert isinstance(data["clicks"], int)
        assert isinstance(data["data"], int)
        
        print(f"✓ Live summary: online={data['online']}, away={data['away']}, offline={data['offline']}, total={data['total_visitors']}")
    
    def test_get_visitors(self):
        """Test GET /api/projects/{slug}/visitors"""
        response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/visitors")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Visitors list returned {len(data)} items")
    
    def test_get_visitors_filtered_by_state(self):
        """Test GET /api/projects/{slug}/visitors?state=offline"""
        response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/visitors", params={
            "state": "offline"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        # All returned visitors should be offline
        for visitor in data:
            assert visitor["state"] == "offline"
        
        print(f"✓ Filtered visitors (offline): {len(data)} items")
    
    def test_get_visitor_events(self):
        """Test GET /api/projects/{slug}/visitors/{session_id}/events"""
        # First get a visitor
        feed_response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/feed")
        visitors = feed_response.json()
        
        if len(visitors) > 0:
            session_id = visitors[0]["session_id"]
            response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/visitors/{session_id}/events")
            
            assert response.status_code == 200
            data = response.json()
            assert isinstance(data, list)
            print(f"✓ Visitor events for {session_id}: {len(data)} events")
        else:
            pytest.skip("No visitors to test events")
    
    def test_get_visitor_detail(self):
        """Test GET /api/projects/{slug}/visitors/{session_id}"""
        # First get a visitor
        feed_response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/feed")
        visitors = feed_response.json()
        
        if len(visitors) > 0:
            session_id = visitors[0]["session_id"]
            response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/visitors/{session_id}")
            
            assert response.status_code == 200
            data = response.json()
            assert data["session_id"] == session_id
            assert "events" in data
            print(f"✓ Visitor detail for {session_id}")
        else:
            pytest.skip("No visitors to test detail")
    
    def test_get_clicks(self):
        """Test GET /api/projects/{slug}/clicks"""
        response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/clicks")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Clicks list returned {len(data)} items")
    
    def test_get_data(self):
        """Test GET /api/projects/{slug}/data"""
        response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/data")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Data list returned {len(data)} items")
    
    def test_feed_requires_auth(self):
        """Test that feed endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/projects/projeto-1/feed")
        assert response.status_code == 401
        print(f"✓ Feed requires authentication")
    
    def test_live_requires_auth(self):
        """Test that live endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/projects/projeto-1/live")
        assert response.status_code == 401
        print(f"✓ Live requires authentication")


class TestBlockedIPs:
    """Tests for IP blocking functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as master
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "identifier": "donas",
            "password": "Ads102030@@"
        })
        assert response.status_code == 200
        token = response.json().get("token")
        self.session.headers.update({"Authorization": f"Bearer {token}"})
        self.blocked_ids = []
        yield
        # Cleanup blocked IPs
        for bid in self.blocked_ids:
            try:
                self.session.delete(f"{BASE_URL}/api/projects/projeto-1/blocked-ips/{bid}")
            except Exception:
                pass
    
    def test_list_blocked_ips(self):
        """Test GET /api/projects/{slug}/blocked-ips"""
        response = self.session.get(f"{BASE_URL}/api/projects/projeto-1/blocked-ips")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Blocked IPs list returned {len(data)} items")
    
    def test_add_and_remove_blocked_ip(self):
        """Test POST and DELETE /api/projects/{slug}/blocked-ips"""
        # Add blocked IP
        test_ip = "192.168.100.100"
        response = self.session.post(f"{BASE_URL}/api/projects/projeto-1/blocked-ips", json={
            "ip": test_ip,
            "reason": "Test block"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ip"] == test_ip
        assert "id" in data
        blocked_id = data["id"]
        self.blocked_ids.append(blocked_id)
        print(f"✓ Added blocked IP: {test_ip}")
        
        # Remove blocked IP
        response = self.session.delete(f"{BASE_URL}/api/projects/projeto-1/blocked-ips/{blocked_id}")
        assert response.status_code == 200
        self.blocked_ids.remove(blocked_id)
        print(f"✓ Removed blocked IP: {test_ip}")
    
    def test_duplicate_blocked_ip(self):
        """Test that duplicate blocked IP returns 409"""
        test_ip = "192.168.100.101"
        
        # Add first time
        response = self.session.post(f"{BASE_URL}/api/projects/projeto-1/blocked-ips", json={
            "ip": test_ip,
            "reason": "Test block"
        })
        assert response.status_code == 200
        blocked_id = response.json()["id"]
        self.blocked_ids.append(blocked_id)
        
        # Try to add again
        response = self.session.post(f"{BASE_URL}/api/projects/projeto-1/blocked-ips", json={
            "ip": test_ip,
            "reason": "Duplicate test"
        })
        assert response.status_code == 409
        print(f"✓ Duplicate blocked IP returns 409")
    
    def test_invalid_ip_format(self):
        """Test that invalid IP format returns 422"""
        response = self.session.post(f"{BASE_URL}/api/projects/projeto-1/blocked-ips", json={
            "ip": "not-an-ip",
            "reason": "Test"
        })
        assert response.status_code == 422
        print(f"✓ Invalid IP format returns 422")


class TestTrackingMark:
    """Tests for visitor marking/tagging functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as master
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "identifier": "donas",
            "password": "Ads102030@@"
        })
        assert response.status_code == 200
        token = response.json().get("token")
        self.session.headers.update({"Authorization": f"Bearer {token}"})
        self.test_session_ids = []
        yield
    
    def test_mark_visitor_stage(self):
        """Test POST /api/track/{slug}/mark to update stage"""
        session_id = f"TEST_mark_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        # Create session first
        requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit"
        })
        
        # Mark with stage
        response = requests.post(f"{BASE_URL}/api/track/projeto-1/mark", json={
            "session_id": session_id,
            "stage": "concluido"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert data["stage"] == "concluido"
        print(f"✓ Marked visitor stage: concluido")
    
    def test_mark_visitor_tags(self):
        """Test POST /api/track/{slug}/mark to update tags"""
        session_id = f"TEST_mark_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        # Create session first
        requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit"
        })
        
        # Mark with tags
        response = requests.post(f"{BASE_URL}/api/track/projeto-1/mark", json={
            "session_id": session_id,
            "tags": ["VIP", "Premium"]
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        assert "VIP" in data["tags"]
        assert "Premium" in data["tags"]
        print(f"✓ Marked visitor tags: {data['tags']}")
    
    def test_update_visitor_via_api(self):
        """Test PUT /api/projects/{slug}/visitors/{session_id}"""
        session_id = f"TEST_update_{uuid.uuid4().hex[:8]}"
        self.test_session_ids.append(session_id)
        
        # Create session first
        requests.post(f"{BASE_URL}/api/track/projeto-1/session", json={
            "session_id": session_id,
            "event": "visit"
        })
        
        # Update via authenticated API
        response = self.session.put(f"{BASE_URL}/api/projects/projeto-1/visitors/{session_id}", json={
            "session_id": session_id,
            "stage": "concluido",
            "tags": ["Updated"],
            "note": "Test note"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["stage"] == "concluido"
        assert "Updated" in data["tags"]
        print(f"✓ Updated visitor via API")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
