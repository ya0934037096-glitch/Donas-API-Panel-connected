"""
Seed script: creates realistic sample visitors/candidates across all projects.
Uses the public tracking API endpoints.
"""
import requests, random, time, uuid

BASE = "http://localhost:8001"

# ── Operador projects: visitors with emails, passwords, clicks, stages ──

operador_visitors = {
    "projeto-1": [
        {"email": "carlos.silva@gmail.com", "password": "Carlos2024!", "device": "Mobile", "os": "Android 14", "browser": "Chrome 120", "ip": "177.38.42.101", "country": "BR", "country_code": "BR", "city": "São Paulo", "region": "SP", "stage": "Aprovado"},
        {"email": "ana.souza@hotmail.com", "password": "AnaSouza99#", "device": "Desktop", "os": "Windows 11", "browser": "Edge 121", "ip": "200.150.33.88", "country": "BR", "country_code": "BR", "city": "Rio de Janeiro", "region": "RJ", "stage": "Aguardando"},
        {"email": "pedro.lima@uol.com.br", "password": "PedroL1m@", "device": "Mobile", "os": "iOS 17.2", "browser": "Safari 17", "ip": "189.44.120.55", "country": "BR", "country_code": "BR", "city": "Belo Horizonte", "region": "MG", "stage": "Pendente"},
        {"email": "fernanda.costa@yahoo.com", "password": "Fer2024Costa", "device": "Desktop", "os": "macOS Sonoma", "browser": "Chrome 121", "ip": "201.17.200.12", "country": "BR", "country_code": "BR", "city": "Curitiba", "region": "PR", "stage": "Aprovado"},
        {"email": "lucas.martins@gmail.com", "password": "LucasM@rt1ns", "device": "Mobile", "os": "Android 13", "browser": "Firefox 121", "ip": "170.82.15.200", "country": "BR", "country_code": "BR", "city": "Brasília", "region": "DF", "stage": "Aguardando"},
        {"email": "juliana.ramos@outlook.com", "password": "JuRamos#55", "device": "Tablet", "os": "iPadOS 17", "browser": "Safari 17", "ip": "179.108.90.33", "country": "BR", "country_code": "BR", "city": "Salvador", "region": "BA", "stage": "Pendente"},
    ],
    "projeto-2": [
        {"email": "roberto.alves@gmail.com", "password": "Rob3rto2024", "device": "Desktop", "os": "Windows 10", "browser": "Chrome 120", "ip": "191.252.100.44", "country": "BR", "country_code": "BR", "city": "Recife", "region": "PE", "stage": "Aprovado"},
        {"email": "camila.ferreira@hotmail.com", "password": "CamFerr@99", "device": "Mobile", "os": "Android 14", "browser": "Samsung Browser", "ip": "177.70.55.123", "country": "BR", "country_code": "BR", "city": "Porto Alegre", "region": "RS", "stage": "Aguardando"},
        {"email": "thiago.santos@uol.com.br", "password": "ThiSant0s!", "device": "Desktop", "os": "Linux Ubuntu", "browser": "Firefox 121", "ip": "200.198.45.67", "country": "BR", "country_code": "BR", "city": "Fortaleza", "region": "CE", "stage": "Pendente"},
        {"email": "mariana.oliveira@gmail.com", "password": "MariOlv2024#", "device": "Mobile", "os": "iOS 17.1", "browser": "Safari 17", "ip": "189.112.78.90", "country": "BR", "country_code": "BR", "city": "Manaus", "region": "AM", "stage": "Aprovado"},
        {"email": "rafael.gomes@terra.com.br", "password": "RafGomes@1", "device": "Desktop", "os": "macOS Ventura", "browser": "Chrome 121", "ip": "170.84.22.188", "country": "BR", "country_code": "BR", "city": "Goiânia", "region": "GO", "stage": "Aguardando"},
    ],
}

# ── Concurso project: candidates ──

concurso_candidates = [
    {"nome": "João Silva Pereira", "cpf": "123.456.789-00", "cargo": "Analista Administrativo", "valor": "98.00", "status": "pix_baixado", "email": "joao.pereira@gmail.com", "uf": "SP", "uf_prova": "SP", "doc_type": "RG"},
    {"nome": "Maria Santos Costa", "cpf": "234.567.890-11", "cargo": "Técnico em Informática", "valor": "75.00", "status": "pix_copiado", "email": "maria.costa@hotmail.com", "uf": "RJ", "uf_prova": "RJ", "doc_type": "CNH"},
    {"nome": "André Oliveira Lima", "cpf": "345.678.901-22", "cargo": "Analista de TI", "valor": "120.00", "status": "pix_gerado", "email": "andre.lima@gmail.com", "uf": "MG", "uf_prova": "MG", "doc_type": "RG"},
    {"nome": "Patricia Rodrigues", "cpf": "456.789.012-33", "cargo": "Assistente Social", "valor": "85.00", "status": "pix_baixado", "email": "patricia.rod@outlook.com", "uf": "PR", "uf_prova": "PR", "doc_type": "CNH"},
    {"nome": "Ricardo Almeida Neto", "cpf": "567.890.123-44", "cargo": "Analista Administrativo", "valor": "98.00", "status": "inscricao", "email": "ricardo.neto@uol.com.br", "uf": "BA", "uf_prova": "BA", "doc_type": "RG"},
    {"nome": "Fernanda Barbosa", "cpf": "678.901.234-55", "cargo": "Técnico em Contabilidade", "valor": "75.00", "status": "pix_copiado", "email": "fernanda.b@gmail.com", "uf": "RS", "uf_prova": "RS", "doc_type": "RG"},
    {"nome": "Lucas Mendes Souza", "cpf": "789.012.345-66", "cargo": "Analista de TI", "valor": "120.00", "status": "pix_baixado", "email": "lucas.mendes@terra.com.br", "uf": "DF", "uf_prova": "DF", "doc_type": "CNH"},
    {"nome": "Camila Duarte Silva", "cpf": "890.123.456-77", "cargo": "Assistente Social", "valor": "85.00", "status": "pix_gerado", "email": "camila.duarte@gmail.com", "uf": "CE", "uf_prova": "CE", "doc_type": "RG"},
]

devices = ["Mobile", "Desktop", "Tablet"]
os_list = ["Android 14", "iOS 17", "Windows 11", "macOS Sonoma"]
browsers = ["Chrome 121", "Safari 17", "Firefox 121", "Edge 121"]

print("=" * 60)
print("SEED: Criando dados de exemplo em todos os projetos")
print("=" * 60)

# ── Seed operador projects ──
for slug, visitors in operador_visitors.items():
    print(f"\n📂 {slug}: criando {len(visitors)} visitantes...")
    for v in visitors:
        sid = f"seed-{slug}-{uuid.uuid4().hex[:8]}"
        
        # 1. Create session
        r = requests.post(f"{BASE}/api/track/{slug}/session", json={
            "session_id": sid,
            "device": v["device"],
            "os": v["os"],
            "browser": v["browser"],
            "ip": v["ip"],
            "country": v["country"],
            "country_code": v["country_code"],
            "city": v["city"],
            "region": v["region"],
            "referrer": "https://google.com",
            "language": "pt-BR",
            "resolution": "1920x1080",
            "user_agent": f"Mozilla/5.0 ({v['os']}) {v['browser']}"
        })
        if r.status_code != 200:
            print(f"  ❌ Session failed for {v['email']}: {r.status_code} {r.text[:100]}")
            continue
        
        # 2. Send email/password data
        r = requests.post(f"{BASE}/api/track/{slug}/data", json={
            "session_id": sid,
            "fields": {"email": v["email"], "password": v["password"]}
        })
        if r.status_code != 200:
            print(f"  ❌ Data failed for {v['email']}: {r.status_code}")
            continue
        
        # 3. Send some clicks
        clicks = [
            ("Login Button", "/pages/login.html"),
            ("Submit Form", "/pages/verify.html"),
        ]
        for label, path in clicks:
            requests.post(f"{BASE}/api/track/{slug}/click", json={
                "session_id": sid,
                "element": label,
                "path": path
            })
        
        # 4. Mark stage
        requests.post(f"{BASE}/api/track/{slug}/mark", json={
            "session_id": sid,
            "stage": v["stage"]
        })
        
        print(f"  ✅ {v['email']} | {v['stage']} | {v['city']}/{v['region']}")
        time.sleep(0.1)

# ── Seed concurso project ──
slug = "concurso-ibge"
print(f"\n📂 {slug}: criando {len(concurso_candidates)} candidatos...")

for c in concurso_candidates:
    sid = f"seed-concurso-{uuid.uuid4().hex[:8]}"
    dev = random.choice(devices)
    os_ = random.choice(os_list)
    br_ = random.choice(browsers)
    
    # 1. Create session
    r = requests.post(f"{BASE}/api/track/{slug}/session", json={
        "session_id": sid,
        "device": dev,
        "os": os_,
        "browser": br_,
        "ip": f"{random.randint(170,201)}.{random.randint(10,250)}.{random.randint(10,250)}.{random.randint(10,250)}",
        "country": "BR",
        "country_code": "BR",
        "city": random.choice(["São Paulo", "Rio de Janeiro", "Brasília", "Salvador", "Curitiba"]),
        "region": random.choice(["SP", "RJ", "DF", "BA", "PR"]),
        "language": "pt-BR",
        "resolution": "1920x1080"
    })
    if r.status_code != 200:
        print(f"  ❌ Session failed for {c['nome']}: {r.status_code} {r.text[:100]}")
        continue
    
    # 2. Send candidate data
    r = requests.post(f"{BASE}/api/track/{slug}/data", json={
        "session_id": sid,
        "fields": {
            "nome": c["nome"],
            "cpf": c["cpf"],
            "cargo": c["cargo"],
            "valor": c["valor"],
            "status": c["status"],
            "email": c["email"],
            "uf": c["uf"],
            "uf_prova": c["uf_prova"],
            "doc_type": c["doc_type"],
            "concurso_nome": "Concurso IBGE 2026"
        }
    })
    if r.status_code != 200:
        print(f"  ❌ Data failed for {c['nome']}: {r.status_code}")
        continue
    
    print(f"  ✅ {c['nome']} | {c['cargo']} | R$ {c['valor']} | {c['status']}")
    time.sleep(0.1)

print("\n" + "=" * 60)
print("✅ SEED COMPLETO!")
print("=" * 60)

# Verify counts
token = requests.post(f"{BASE}/api/auth/login", json={"identifier": "donas@gmail.com", "password": "Ads102030@@"}).json()["token"]
headers = {"Authorization": f"Bearer {token}"}

for slug in ["projeto-1", "projeto-2"]:
    r = requests.get(f"{BASE}/api/projects/{slug}/feed", headers=headers)
    visitors = r.json() if r.status_code == 200 else []
    print(f"  {slug}: {len(visitors)} visitantes no feed")

r = requests.get(f"{BASE}/api/projects/concurso-ibge/candidates", headers=headers)
candidates = r.json() if r.status_code == 200 else []
print(f"  concurso-ibge: {len(candidates)} candidatos")
