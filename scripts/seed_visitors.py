"""
Seed realistic visitor data into ALL projects via tracking API.
Run once: python scripts/seed_visitors.py
"""
import asyncio
import random
import uuid
from datetime import datetime, timedelta, timezone
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv

load_dotenv("/app/backend/.env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# --- Realistic Brazilian data ---
NAMES = [
    "Carlos Silva", "Ana Souza", "João Oliveira", "Maria Santos", "Pedro Costa",
    "Juliana Lima", "Rafael Pereira", "Fernanda Alves", "Lucas Rodrigues", "Camila Ferreira",
    "Bruno Martins", "Larissa Gomes", "Thiago Araújo", "Patrícia Ribeiro", "Diego Nascimento",
    "Amanda Carvalho", "Felipe Barbosa", "Gabriela Rocha", "Gustavo Mendes", "Isabela Dias",
    "Vinícius Cardoso", "Mariana Correia", "Henrique Teixeira", "Letícia Moura", "Eduardo Nunes"
]

EMAILS_DOMAINS = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com.br", "uol.com.br", "live.com"]

PASSWORDS = [
    "123456", "senha123", "brasil2024", "amor2025", "qwerty123",
    "abc12345", "minhasenha", "pedro123", "jul!ana99", "1234mudar",
    "acesso01", "P@ssw0rd", "teste123", "carlos.s", "meuamor",
]

CITIES = [
    ("São Paulo", "SP", "Brasil", "BR"),
    ("Rio de Janeiro", "RJ", "Brasil", "BR"),
    ("Belo Horizonte", "MG", "Brasil", "BR"),
    ("Salvador", "BA", "Brasil", "BR"),
    ("Brasília", "DF", "Brasil", "BR"),
    ("Curitiba", "PR", "Brasil", "BR"),
    ("Fortaleza", "CE", "Brasil", "BR"),
    ("Recife", "PE", "Brasil", "BR"),
    ("Manaus", "AM", "Brasil", "BR"),
    ("Porto Alegre", "RS", "Brasil", "BR"),
    ("Goiânia", "GO", "Brasil", "BR"),
    ("Belém", "PA", "Brasil", "BR"),
    ("Campinas", "SP", "Brasil", "BR"),
    ("Florianópolis", "SC", "Brasil", "BR"),
    ("Vitória", "ES", "Brasil", "BR"),
]

DEVICES = [
    ("mobile", "Android", "Chrome"),
    ("mobile", "Android", "Samsung Internet"),
    ("mobile", "iOS", "Safari"),
    ("mobile", "iOS", "Chrome"),
    ("desktop", "Windows", "Chrome"),
    ("desktop", "Windows", "Edge"),
    ("desktop", "Windows", "Firefox"),
    ("desktop", "macOS", "Safari"),
    ("desktop", "macOS", "Chrome"),
    ("desktop", "Linux", "Firefox"),
]

PAGES = ["/login", "/account", "/dashboard", "/verify", "/home", "/profile", "/settings", "/2fa"]

STAGES = ["aguardando", "aguardando", "aguardando", "concluido", "em andamento", "negado"]

STATES = ["online", "online", "online", "away", "offline"]


def random_ip():
    return f"{random.randint(100,220)}.{random.randint(1,254)}.{random.randint(1,254)}.{random.randint(1,254)}"


def random_email(name):
    first = name.split()[0].lower()
    last = name.split()[-1].lower()
    num = random.randint(1, 999)
    patterns = [
        f"{first}.{last}@{random.choice(EMAILS_DOMAINS)}",
        f"{first}{num}@{random.choice(EMAILS_DOMAINS)}",
        f"{first}_{last}{random.randint(10,99)}@{random.choice(EMAILS_DOMAINS)}",
        f"{first[0]}{last}@{random.choice(EMAILS_DOMAINS)}",
    ]
    return random.choice(patterns)


def now_iso_offset(minutes_ago=0):
    dt = datetime.now(timezone.utc) - timedelta(minutes=minutes_ago)
    return dt.strftime("%Y-%m-%dT%H:%M:%S.000Z")


def short_code(sid):
    return sid[:6].upper()


async def seed_project(project_slug, project_id, num_visitors, include_commands=True):
    """Create visitors for a single project."""
    print(f"\n  → Seeding {num_visitors} visitors for '{project_slug}'...")
    
    for i in range(num_visitors):
        name = random.choice(NAMES)
        email = random_email(name)
        password = random.choice(PASSWORDS)
        city, region, country, cc = random.choice(CITIES)
        device_type, os_name, browser = random.choice(DEVICES)
        ip = random_ip()
        session_id = str(uuid.uuid4())
        minutes_ago = random.randint(0, 180)  # last 3 hours
        first_seen = now_iso_offset(minutes_ago)
        last_seen = now_iso_offset(max(0, minutes_ago - random.randint(0, 30)))
        state = random.choice(STATES)
        stage = random.choice(STAGES)
        path = random.choice(PAGES)
        clicks = random.randint(0, 15)
        visits = random.randint(1, 5)
        
        has_email = random.random() < 0.7  # 70% have email
        has_password = has_email and random.random() < 0.6  # 60% of those with email also have password

        # Create session document directly in MongoDB for more control
        session_doc = {
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "session_id": session_id,
            "short_id": short_code(session_id),
            "ip": ip,
            "state": state,
            "first_seen": first_seen,
            "last_seen": last_seen,
            "blocked": False,
            "device": device_type,
            "os": os_name,
            "browser": browser,
            "country": country,
            "country_code": cc,
            "city": city,
            "region": region,
            "path": path,
            "pages": ["/", path, random.choice(PAGES)],
            "visits": visits,
            "click_count": clicks,
            "data_count": 1 if has_email else 0,
            "email": email if has_email else "",
            "password": password if has_password else "",
            "name": name if random.random() < 0.4 else "",
            "stage": stage,
            "tags": random.choice([[], [], ["DP"], ["VIP"], ["DP", "RET"]]),
            "referrer": random.choice(["https://google.com", "https://facebook.com", "", "", ""]),
            "language": "pt-BR",
            "screen": random.choice(["1920x1080", "375x812", "414x896", "1366x768", "360x640"]),
        }
        
        await db.visitor_sessions.insert_one(session_doc)
        
        # Add data entries (email/password capture events)
        if has_email:
            data_doc = {
                "id": str(uuid.uuid4()),
                "project_id": project_id,
                "session_id": session_id,
                "fields": {"email": email},
                "path": path,
                "at": first_seen,
            }
            if has_password:
                data_doc["fields"]["password"] = password
            await db.visitor_data.insert_one(data_doc)
        
        # Add click events
        for c in range(min(clicks, 3)):
            click_doc = {
                "id": str(uuid.uuid4()),
                "project_id": project_id,
                "session_id": session_id,
                "path": random.choice(PAGES),
                "element": random.choice(["Submit", "Login", "Entrar", "Continuar", "Verificar", "Enviar"]),
                "at": now_iso_offset(minutes_ago - c),
            }
            await db.visitor_clicks.insert_one(click_doc)
        
        # Add some commands for some visitors
        if include_commands and random.random() < 0.3 and state == "online":
            cmd_map = {
                "Aguardar": "/loading",
                "2FA Auth": "/authenticator",
                "Inválido": "/invalid-login",
                "SMS Code": "/sms-code",
            }
            cmd_name, cmd_route = random.choice(list(cmd_map.items()))
            cmd_doc = {
                "id": str(uuid.uuid4()),
                "project_id": project_id,
                "session_id": session_id,
                "command": cmd_name,
                "route": cmd_route,
                "status": random.choice(["ack", "pending", "ack"]),
                "created_at": now_iso_offset(minutes_ago - 2),
                "ack_at": now_iso_offset(minutes_ago - 1) if random.random() > 0.3 else None,
            }
            await db.commands.insert_one(cmd_doc)
        
        status_emoji = "🟢" if state == "online" else ("🟡" if state == "away" else "⚫")
        email_str = f"📧 {email}" if has_email else "—"
        print(f"    {status_emoji} {name:20s} | {email_str:35s} | {city:16s} | {device_type}/{os_name}/{browser}")

    print(f"  ✅ {num_visitors} visitors created for '{project_slug}'")


async def seed_concurso_extra(project_slug, project_id, num_candidates):
    """Add extra candidates to concurso projects."""
    print(f"\n  → Seeding {num_candidates} extra candidates for '{project_slug}'...")
    
    CARGOS = ["Analista", "Técnico", "Assistente", "Auditor", "Perito", "Agente"]
    UFS = ["SP", "RJ", "MG", "BA", "PR", "RS", "CE", "PE", "GO", "SC"]
    DOC_TYPES = ["RG", "CNH", "RG", "CNH", "Passaporte"]
    STATUSES = ["inscrito", "pix_copiado", "pix_baixado", "inscrito", "inscrito", "pix_copiado"]
    
    for i in range(num_candidates):
        name = random.choice(NAMES)
        cpf = f"{random.randint(100,999)}.{random.randint(100,999)}.{random.randint(100,999)}-{random.randint(10,99)}"
        email = random_email(name)
        cargo = random.choice(CARGOS)
        uf = random.choice(UFS)
        valor = random.choice([85.0, 95.0, 120.0, 150.0, 65.0])
        status = random.choice(STATUSES)
        session_id = str(uuid.uuid4())
        minutes_ago = random.randint(0, 1440)  # last 24h
        
        candidate_doc = {
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "session_id": session_id,
            "name": name,
            "cpf": cpf,
            "email": email,
            "cargo": cargo,
            "uf": uf,
            "uf_prova": uf,
            "protocolo": f"IBGE-{random.randint(100000,999999)}",
            "concurso_nome": "IBGE 2026",
            "doc_type": random.choice(DOC_TYPES),
            "value": valor,
            "status": status,
            "device": random.choice(["mobile", "desktop"]),
            "created_at": now_iso_offset(minutes_ago),
        }
        await db.concurso_candidates.insert_one(candidate_doc)
    
    print(f"  ✅ {num_candidates} candidates added to '{project_slug}'")


async def main():
    print("=" * 60)
    print("🔄 SEEDING VISITOR DATA FOR ALL PROJECTS")
    print("=" * 60)
    
    projects = await db.projects.find({}).to_list(50)
    
    if not projects:
        print("❌ No projects found!")
        return
    
    for p in projects:
        pid = str(p["_id"])
        slug = p["slug"]
        template = p.get("template", "operador")
        
        print(f"\n{'─' * 50}")
        print(f"📂 Project: {p['name']} (slug: {slug}, template: {template})")
        
        # Seed visitors for operador projects
        if template == "operador":
            await seed_project(slug, pid, num_visitors=12, include_commands=True)
        
        # Seed visitors + extra candidates for concurso projects
        elif template == "concurso":
            await seed_project(slug, pid, num_visitors=8, include_commands=False)
            await seed_concurso_extra(slug, pid, num_candidates=10)
    
    print(f"\n{'=' * 60}")
    print("✅ ALL PROJECTS SEEDED SUCCESSFULLY!")
    print("=" * 60)
    
    client.close()


if __name__ == "__main__":
    asyncio.run(main())
