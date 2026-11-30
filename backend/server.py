import asyncio
import unicodedata
import uuid
import os
import logging
from contextlib import suppress
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Annotated, Literal, Optional

import bcrypt
import jwt
from bson import ObjectId
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, Depends, HTTPException, Header
from motor.motor_asyncio import AsyncIOMotorClient
import re
from pydantic import AliasChoices, BaseModel, BeforeValidator, ConfigDict, Field, field_validator
from pymongo import ASCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]
JWT_SECRET = os.environ['JWT_SECRET']
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')

INDEXES: dict[str, list[IndexModel]] = {
    "users": [
        IndexModel([("email", ASCENDING)], name="email", unique=True, sparse=True),
        IndexModel([("username", ASCENDING)], name="username", unique=True),
    ],
    "domains": [IndexModel([("name", ASCENDING)], name="name", unique=True), IndexModel([("project_ids", ASCENDING)], name="project_ids")],
    "projects": [IndexModel([("slug", ASCENDING)], name="slug", unique=True)],
    "activity": [IndexModel([("at", ASCENDING)], name="at"), IndexModel([("project_ids", ASCENDING)], name="project_ids")],
    "visitor_sessions": [IndexModel([("project_id", ASCENDING), ("session_id", ASCENDING)], name="project_session", unique=True)],
    "track_events": [IndexModel([("project_id", ASCENDING), ("type", ASCENDING), ("at", ASCENDING)], name="project_type_at")],
    "blocked_ips": [IndexModel([("project_id", ASCENDING), ("ip", ASCENDING)], name="project_ip", unique=True)],
    "project_notifications": [IndexModel([("project_id", ASCENDING)], name="notif_project", unique=True)],
    "commands": [
        IndexModel([("project_id", ASCENDING), ("session_id", ASCENDING), ("status", ASCENDING)], name="cmd_project_session_status"),
        IndexModel([("project_id", ASCENDING), ("sent_at", ASCENDING)], name="cmd_project_sent"),
    ],
    "candidates": [
        IndexModel([("project_id", ASCENDING), ("created_at", ASCENDING)], name="cand_project_date"),
        IndexModel([("project_id", ASCENDING), ("cpf", ASCENDING)], name="cand_project_cpf"),
        IndexModel([("project_id", ASCENDING), ("session_id", ASCENDING)], name="cand_project_session"),
    ],
    "concurso_activity": [
        IndexModel([("project_id", ASCENDING), ("at", ASCENDING)], name="concact_project_at"),
    ],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")
    id: Optional[PyObjectId] = Field(default=None, validation_alias=AliasChoices("_id", "id"))

    @classmethod
    def from_mongo(cls, doc):
        return cls.model_validate(doc) if doc else None

    def to_mongo(self):
        data = self.model_dump(by_alias=True, exclude={"id"})
        return data


class User(BaseDocument):
    email: Optional[str] = None
    username: str
    name: str
    role: Literal["master", "operador"]
    password_hash: str


class UserOut(BaseModel):
    id: str
    email: Optional[str]
    username: str
    name: str
    role: str
    project_ids: list[str] = []


class UserCreateIn(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    name: str = Field(min_length=2, max_length=60)
    password: str = Field(min_length=6)

    @field_validator("username", mode="before")
    @classmethod
    def clean_username(cls, v):
        v = str(v).strip().lower()
        if not re.fullmatch(r"[a-z0-9._-]{3,30}", v):
            raise ValueError("Username: apenas letras minúsculas, números, pontos, traços e underlines")
        return v


class UserUpdateIn(BaseModel):
    name: str = Field(default="", max_length=60)
    password: str = Field(default="", max_length=200)
    project_ids: list[str] = []


class DomainIn(BaseModel):
    name: str = Field(min_length=3, max_length=253)
    environment: Literal["Produção", "Homologação"] = "Produção"
    project_ids: list[str] = []
    ssl: bool = True
    active: bool = True
    notes: str = ""

    @field_validator("name", mode="before")
    @classmethod
    def clean_name(cls, v):
        v = str(v).strip().lower()
        if not re.fullmatch(r"(?=.{3,253}$)([a-z0-9-]+\.)+[a-z]{2,}", v):
            raise ValueError("Domínio inválido (ex: api.seudominio.com.br)")
        return v


class Domain(BaseDocument, DomainIn):
    created_at: str = ""
    updated_at: str = ""


HEX = r"^#[0-9a-fA-F]{6}$"


class Credential(BaseModel):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    label: str
    kind: str = "Token"
    value: str = ""
    updated_at: str = ""


class CredentialIn(BaseModel):
    label: str = Field(min_length=1, max_length=60)
    kind: Literal["URL", "Token", "Webhook", "Chave", "Senha", "Outro"] = "Token"
    value: str = Field(min_length=1, max_length=4000)

    @field_validator("label", "value", mode="before")
    @classmethod
    def strip_text(cls, v):
        return str(v).strip()


class CredentialUpdate(CredentialIn):
    value: str = Field(default="", max_length=4000)  # empty = keep current value


class Wallet(BaseModel):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    label: str
    network: str = "Outro"
    address: str = ""
    created_at: str = ""


class WalletIn(BaseModel):
    label: str = Field(min_length=1, max_length=60)
    network: Literal["Bitcoin", "Ethereum", "BNB", "Solana", "Tron", "Polygon", "USDT", "Outro"] = "Outro"
    address: str = Field(min_length=1, max_length=200)

    @field_validator("label", "address", mode="before")
    @classmethod
    def strip_text(cls, v):
        return str(v).strip()


class ProjectIn(BaseModel):
    name: str = Field(min_length=2, max_length=40)
    tagline: str = Field(default="", max_length=80)
    description: str = Field(default="", max_length=2000)
    color: str = Field(default="#8B5CF6", pattern=HEX)
    image: str = Field(default="", max_length=1000)
    status: Literal["Ativo", "Em desenvolvimento", "Pausado"] = "Ativo"
    template: Literal["operador", "concurso", "faturas"] = "operador"
    member_ids: list[str] = []

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, v):
        return str(v).strip()


class Project(BaseDocument, ProjectIn):
    slug: str = ""
    credentials: list[Credential] = []
    wallets: list[Wallet] = []
    created_at: str = ""
    updated_at: str = ""


class ProjectOut(ProjectIn):
    id: str
    slug: str
    credentials_count: int = 0
    wallets_count: int = 0
    domains_count: int = 0
    domains_active: int = 0
    created_at: str = ""
    updated_at: str = ""


class CredentialOut(BaseModel):
    id: str
    label: str
    kind: str
    masked: str
    updated_at: str = ""


class Activity(BaseDocument):
    project_ids: list[str] = []
    project_names: list[str] = []
    user_name: str = ""
    kind: str = "info"
    message: str = ""
    at: str = ""


class SettingsIn(BaseModel):
    panel_name: str = "Donas API Panel connected"
    timezone: str = "America/Sao_Paulo"
    pdax_webhook: str = ""
    bling_webhook: str = ""
    notifications: bool = True
    compact: bool = False


class TelegramSettingsIn(BaseModel):
    bot_token: str = ""
    chat_id: str = ""
    enabled: bool = True


class LoginIn(BaseModel):
    identifier: str
    password: str


class PasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


def now_iso():
    return datetime.now(timezone.utc).isoformat()


async def user_out(u: User) -> UserOut:
    # Find which projects this user is a member of
    if u.role == "master":
        pids = [str(d["_id"]) for d in await db.projects.find({}, {"_id": 1}).to_list(500)]
    else:
        pids = [str(d["_id"]) for d in await db.projects.find({"member_ids": u.id}, {"_id": 1}).to_list(500)]
    return UserOut(id=u.id, email=u.email, username=u.username, name=u.name, role=u.role, project_ids=pids)


async def get_current_user(authorization: str = Header(default="")) -> User:
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Não autenticado")
    try:
        payload = jwt.decode(authorization[7:], JWT_SECRET, algorithms=["HS256"])
        doc = await db.users.find_one({"_id": ObjectId(payload["sub"])})
    except Exception:
        raise HTTPException(401, "Sessão inválida")
    if not doc:
        raise HTTPException(401, "Usuário não encontrado")
    return User.from_mongo(doc)


async def require_master(user: User = Depends(get_current_user)) -> User:
    if user.role != "master":
        raise HTTPException(403, "Apenas o usuário master pode alterar isso")
    return user


app = FastAPI()
api = APIRouter(prefix="/api")


@api.get("/")
async def root():
    return {"message": "Donas API Panel connected"}


@api.post("/auth/login")
async def login(body: LoginIn):
    ident = body.identifier.strip().lower()
    doc = await db.users.find_one({"$or": [{"email": ident}, {"username": ident}]})
    user = User.from_mongo(doc)
    if not user or not bcrypt.checkpw(body.password.encode(), user.password_hash.encode()):
        raise HTTPException(401, "Login ou senha inválidos")
    token = jwt.encode({"sub": user.id, "exp": datetime.now(timezone.utc) + timedelta(days=7)}, JWT_SECRET, algorithm="HS256")
    return {"token": token, "user": await user_out(user)}


@api.get("/auth/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)):
    return await user_out(user)


@api.post("/auth/change-password")
async def change_password(body: PasswordIn, user: User = Depends(get_current_user)):
    if not bcrypt.checkpw(body.current_password.encode(), user.password_hash.encode()):
        raise HTTPException(400, "Senha atual incorreta")
    new_hash = bcrypt.hashpw(body.new_password.encode(), bcrypt.gensalt()).decode()
    await db.users.update_one({"_id": ObjectId(user.id)}, {"$set": {"password_hash": new_hash}})
    return {"ok": True}


@api.get("/users", response_model=list[UserOut])
async def list_users(_: User = Depends(get_current_user)):
    docs = await db.users.find().to_list(100)
    return [await user_out(User.from_mongo(d)) for d in docs]


@api.post("/users", response_model=UserOut)
async def create_user(body: UserCreateIn, user: User = Depends(require_master)):
    if await db.users.find_one({"username": body.username}):
        raise HTTPException(409, "Username já existe")
    pw_hash = bcrypt.hashpw(body.password.encode(), bcrypt.gensalt()).decode()
    new_user = User(username=body.username, name=body.name.strip(), role="operador", password_hash=pw_hash)
    doc = new_user.to_mongo()
    doc.pop("email", None)
    res = await db.users.insert_one(doc)
    new_user.id = str(res.inserted_id)
    await log(user, f"Operador {body.name} criado", kind="user")
    return await user_out(new_user)


@api.put("/users/{user_id}", response_model=UserOut)
async def update_user(user_id: str, body: UserUpdateIn, user: User = Depends(require_master)):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(404, "Usuário não encontrado")
    doc = await db.users.find_one({"_id": ObjectId(user_id)})
    if not doc:
        raise HTTPException(404, "Usuário não encontrado")
    target = User.from_mongo(doc)
    if target.role == "master":
        raise HTTPException(403, "Não é possível editar o master por aqui")
    updates = {}
    if body.name.strip():
        updates["name"] = body.name.strip()
    if body.password:
        updates["password_hash"] = bcrypt.hashpw(body.password.encode(), bcrypt.gensalt()).decode()
    if updates:
        await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": updates})
    # --- sync project memberships ---
    new_pids = set(body.project_ids)
    all_projects = await db.projects.find({}, {"_id": 1, "member_ids": 1}).to_list(500)
    for p in all_projects:
        pid = str(p["_id"])
        members = p.get("member_ids", [])
        if pid in new_pids and user_id not in members:
            await db.projects.update_one({"_id": p["_id"]}, {"$addToSet": {"member_ids": user_id}})
        elif pid not in new_pids and user_id in members:
            await db.projects.update_one({"_id": p["_id"]}, {"$pull": {"member_ids": user_id}})
    updated_doc = await db.users.find_one({"_id": ObjectId(user_id)})
    result = User.from_mongo(updated_doc)
    await log(user, f"Operador {result.name} atualizado", kind="user")
    return await user_out(result)


@api.delete("/users/{user_id}")
async def delete_user(user_id: str, user: User = Depends(require_master)):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(404, "Usuário não encontrado")
    doc = await db.users.find_one({"_id": ObjectId(user_id)})
    if not doc:
        raise HTTPException(404, "Usuário não encontrado")
    target = User.from_mongo(doc)
    if target.role == "master":
        raise HTTPException(403, "Não é possível apagar o master")
    if target.id == user.id:
        raise HTTPException(403, "Não pode apagar a si mesmo")
    # Remove user from all project member_ids
    await db.projects.update_many({"member_ids": user_id}, {"$pull": {"member_ids": user_id}})
    await db.users.delete_one({"_id": ObjectId(user_id)})
    await log(user, f"Operador {target.name} removido", kind="delete")
    return {"ok": True}


# ---------- helpers: projects / access / activity ----------
def slugify(name: str) -> str:
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") or "projeto"


def can_access(user: User, project: Project) -> bool:
    return user.role == "master" or (user.id in project.member_ids)


async def accessible_projects(user: User) -> list[Project]:
    q = {} if user.role == "master" else {"member_ids": user.id}
    docs = await db.projects.find(q).sort("created_at", 1).to_list(500)
    return [Project.from_mongo(d) for d in docs]


async def get_project_or_404(slug: str, user: User) -> Project:
    doc = await db.projects.find_one({"slug": slug})
    if not doc and ObjectId.is_valid(slug):
        doc = await db.projects.find_one({"_id": ObjectId(slug)})
    p = Project.from_mongo(doc)
    if not p or not can_access(user, p):
        raise HTTPException(404, "Projeto não encontrado")
    return p


def mask(v: str, kind: str = "Token") -> str:
    if kind in ("URL", "Webhook") and len(v) > 12:
        return f"{v[:4]}{'•' * 8}{v[-4:]}"
    if kind not in ("Senha", "Chave") and len(v) >= 16:
        return f"{'•' * 8}{v[-4:]}"
    return "•" * 8


async def log(user: User, message: str, project_ids: list[str] | None = None, kind: str = "info"):
    ids = project_ids or []
    names = []
    if ids:
        docs = await db.projects.find({"_id": {"$in": [ObjectId(i) for i in ids if ObjectId.is_valid(i)]}}).to_list(100)
        names = [d["name"] for d in docs]
    a = Activity(project_ids=ids, project_names=names, user_name=user.name, kind=kind, message=message, at=now_iso())
    await db.activity.insert_one(a.to_mongo())


async def project_out(p: Project) -> ProjectOut:
    total = await db.domains.count_documents({"project_ids": p.id})
    active = await db.domains.count_documents({"project_ids": p.id, "active": True})
    return ProjectOut(**p.model_dump(exclude={"credentials", "wallets"}), credentials_count=len(p.credentials),
                      wallets_count=len(p.wallets), domains_count=total, domains_active=active)


async def validate_members(ids: list[str]) -> list[str]:
    clean = list(dict.fromkeys(i for i in ids if ObjectId.is_valid(i)))
    if not clean:
        return []
    docs = await db.users.find({"_id": {"$in": [ObjectId(i) for i in clean]}, "role": "operador"}).to_list(500)
    return [str(d["_id"]) for d in docs]


async def validate_domain_projects(ids: list[str], user: User) -> list[str]:
    allowed = {p.id for p in await accessible_projects(user)}
    clean = list(dict.fromkeys(ids))
    bad = [i for i in clean if i not in allowed]
    if bad:
        raise HTTPException(400, "Projeto inválido ou sem permissão")
    return clean


def domain_scope(user: User, allowed_ids: list[str]) -> dict:
    if user.role == "master":
        return {}
    return {"$or": [{"project_ids": {"$size": 0}}, {"project_ids": {"$in": allowed_ids}}]}


# ---------- projects ----------

# ---- Project Notifications (must be BEFORE {slug} routes) ----
@api.get("/projects/notifications")
async def get_project_notifications(user: User = Depends(get_current_user)):
    """Return unseen login counts per project for the sidebar badge."""
    docs = await db.project_notifications.find({}, {"_id": 0}).to_list(100)
    return {d["project_id"]: d.get("count", 0) for d in docs if d.get("count", 0) > 0}


@api.post("/projects/notifications/clear/{slug}")
async def clear_project_notifications(slug: str, user: User = Depends(get_current_user)):
    """Clear notification badge when user opens a project."""
    p = await get_project_or_404(slug, user)
    await db.project_notifications.update_one(
        {"project_id": p.id}, {"$set": {"count": 0}}, upsert=True
    )
    return {"ok": True}


@api.get("/projects", response_model=list[ProjectOut])
async def list_projects(user: User = Depends(get_current_user)):
    return [await project_out(p) for p in await accessible_projects(user)]


@api.post("/projects", response_model=ProjectOut)
async def create_project(body: ProjectIn, user: User = Depends(require_master)):
    if await db.projects.find_one({"name": {"$regex": f"^{re.escape(body.name)}$", "$options": "i"}}):
        raise HTTPException(409, "Já existe um projeto com esse nome")
    base, n = slugify(body.name), 2
    root = base
    while await db.projects.find_one({"slug": base}):
        base, n = f"{root}-{n}", n + 1
    p = Project(**{**body.model_dump(), "member_ids": await validate_members(body.member_ids)},
                slug=base, created_at=now_iso(), updated_at=now_iso())
    res = await db.projects.insert_one(p.to_mongo())
    p.id = str(res.inserted_id)
    await log(user, f"Projeto {p.name} criado", [p.id], "project")
    return await project_out(p)


@api.get("/projects/{slug}", response_model=ProjectOut)
async def get_project(slug: str, user: User = Depends(get_current_user)):
    return await project_out(await get_project_or_404(slug, user))


@api.put("/projects/{slug}", response_model=ProjectOut)
async def update_project(slug: str, body: ProjectIn, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    clash = await db.projects.find_one({"name": {"$regex": f"^{re.escape(body.name)}$", "$options": "i"}, "_id": {"$ne": ObjectId(p.id)}})
    if clash:
        raise HTTPException(409, "Já existe um projeto com esse nome")
    data = {**body.model_dump(), "member_ids": await validate_members(body.member_ids), "updated_at": now_iso()}
    doc = await db.projects.find_one_and_update({"_id": ObjectId(p.id)}, {"$set": data}, return_document=True)
    await log(user, f"Projeto {body.name} atualizado", [p.id], "project")
    return await project_out(Project.from_mongo(doc))


@api.delete("/projects/{slug}")
async def delete_project(slug: str, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    # keep the deleted id so only the master (who sees everything) gets this entry
    await log(user, f"Projeto {p.name} removido", [p.id], "delete")
    await db.projects.delete_one({"_id": ObjectId(p.id)})
    await db.domains.update_many({"project_ids": p.id}, {"$pull": {"project_ids": p.id}})
    return {"ok": True}


# ---------- credentials ----------
@api.get("/projects/{slug}/credentials", response_model=list[CredentialOut])
async def list_credentials(slug: str, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    return [CredentialOut(id=c.id, label=c.label, kind=c.kind, masked=mask(c.value, c.kind), updated_at=c.updated_at) for c in p.credentials]


@api.get("/projects/{slug}/credentials/{cid}/reveal")
async def reveal_credential(slug: str, cid: str, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    c = next((c for c in p.credentials if c.id == cid), None)
    if not c:
        raise HTTPException(404, "Credencial não encontrada")
    await log(user, f"Credencial \"{c.label}\" visualizada", [p.id], "secret")
    return {"value": c.value}


@api.post("/projects/{slug}/credentials", response_model=CredentialOut)
async def add_credential(slug: str, body: CredentialIn, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    c = Credential(**body.model_dump(), updated_at=now_iso())
    await db.projects.update_one({"_id": ObjectId(p.id)}, {"$push": {"credentials": c.model_dump()}})
    await log(user, f"Credencial \"{c.label}\" adicionada", [p.id], "secret")
    return CredentialOut(id=c.id, label=c.label, kind=c.kind, masked=mask(c.value, c.kind), updated_at=c.updated_at)


@api.put("/projects/{slug}/credentials/{cid}", response_model=CredentialOut)
async def update_credential(slug: str, cid: str, body: CredentialUpdate, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    c = next((c for c in p.credentials if c.id == cid), None)
    if not c:
        raise HTTPException(404, "Credencial não encontrada")
    value = body.value or c.value
    ts = now_iso()
    await db.projects.update_one(
        {"_id": ObjectId(p.id), "credentials.id": cid},
        {"$set": {"credentials.$.label": body.label, "credentials.$.kind": body.kind,
                  "credentials.$.value": value, "credentials.$.updated_at": ts}})
    await log(user, f"Credencial \"{body.label}\" atualizada", [p.id], "secret")
    return CredentialOut(id=cid, label=body.label, kind=body.kind, masked=mask(value, body.kind), updated_at=ts)


@api.delete("/projects/{slug}/credentials/{cid}")
async def delete_credential(slug: str, cid: str, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    c = next((c for c in p.credentials if c.id == cid), None)
    if not c:
        raise HTTPException(404, "Credencial não encontrada")
    await db.projects.update_one({"_id": ObjectId(p.id)}, {"$pull": {"credentials": {"id": cid}}})
    await log(user, f"Credencial \"{c.label}\" removida", [p.id], "delete")
    return {"ok": True}


# ---------- wallets ----------
@api.get("/projects/{slug}/wallets", response_model=list[Wallet])
async def list_wallets(slug: str, user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    return p.wallets


@api.post("/projects/{slug}/wallets", response_model=Wallet)
async def add_wallet(slug: str, body: WalletIn, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    w = Wallet(**body.model_dump(), created_at=now_iso())
    await db.projects.update_one({"_id": ObjectId(p.id)}, {"$push": {"wallets": w.model_dump()}})
    await log(user, f"Carteira \"{w.label}\" adicionada", [p.id], "wallet")
    return w


@api.put("/projects/{slug}/wallets/{wid}", response_model=Wallet)
async def update_wallet(slug: str, wid: str, body: WalletIn, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    w = next((w for w in p.wallets if w.id == wid), None)
    if not w:
        raise HTTPException(404, "Carteira não encontrada")
    await db.projects.update_one(
        {"_id": ObjectId(p.id), "wallets.id": wid},
        {"$set": {"wallets.$.label": body.label, "wallets.$.network": body.network, "wallets.$.address": body.address}})
    await log(user, f"Carteira \"{body.label}\" atualizada", [p.id], "wallet")
    return Wallet(id=wid, label=body.label, network=body.network, address=body.address, created_at=w.created_at)


@api.delete("/projects/{slug}/wallets/{wid}")
async def delete_wallet(slug: str, wid: str, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    w = next((w for w in p.wallets if w.id == wid), None)
    if not w:
        raise HTTPException(404, "Carteira não encontrada")
    await db.projects.update_one({"_id": ObjectId(p.id)}, {"$pull": {"wallets": {"id": wid}}})
    await log(user, f"Carteira \"{w.label}\" removida", [p.id], "delete")
    return {"ok": True}


# ---------- activity ----------
@api.get("/activity", response_model=list[Activity])
async def list_activity(project: Optional[str] = None, limit: int = 20, user: User = Depends(get_current_user)):
    limit = max(1, min(limit, 100))
    if project:
        p = await get_project_or_404(project, user)
        q = {"project_ids": p.id}
    elif user.role == "master":
        q = {}
    else:
        ids = [p.id for p in await accessible_projects(user)]
        q = {"$or": [{"project_ids": {"$size": 0}}, {"project_ids": {"$in": ids}}]}
    docs = await db.activity.find(q).sort("at", -1).to_list(limit)
    return [Activity.from_mongo(d) for d in docs]


# ---------- domains ----------
@api.get("/domains", response_model=list[Domain])
async def list_domains(project: Optional[str] = None, user: User = Depends(get_current_user)):
    allowed = [p.id for p in await accessible_projects(user)]
    q = domain_scope(user, allowed)
    if project:
        p = await get_project_or_404(project, user)
        q = {"project_ids": p.id}
    docs = await db.domains.find(q).sort("created_at", -1).to_list(500)
    return [Domain.from_mongo(d) for d in docs]


async def find_scoped_domain(domain_id: str, user: User) -> Domain:
    if not ObjectId.is_valid(domain_id):
        raise HTTPException(404, "Domínio não encontrado")
    allowed = [p.id for p in await accessible_projects(user)]
    doc = await db.domains.find_one({"_id": ObjectId(domain_id), **domain_scope(user, allowed)})
    if not doc:
        raise HTTPException(404, "Domínio não encontrado")
    return Domain.from_mongo(doc)


@api.post("/domains", response_model=Domain)
async def create_domain(body: DomainIn, user: User = Depends(get_current_user)):
    name = body.name.strip().lower()
    pids = await validate_domain_projects(body.project_ids, user)
    if await db.domains.find_one({"name": name}):
        raise HTTPException(409, "Domínio já cadastrado")
    d = Domain(**{**body.model_dump(), "name": name, "project_ids": pids}, created_at=now_iso(), updated_at=now_iso())
    res = await db.domains.insert_one(d.to_mongo())
    d.id = str(res.inserted_id)
    await log(user, f"Domínio {name} cadastrado", pids, "domain")
    return d


@api.put("/domains/{domain_id}", response_model=Domain)
async def update_domain(domain_id: str, body: DomainIn, user: User = Depends(get_current_user)):
    name = body.name.strip().lower()
    current = await find_scoped_domain(domain_id, user)
    pids = await validate_domain_projects(body.project_ids, user)
    if user.role != "master":
        # keep links to projects the operator cannot see
        allowed = {p.id for p in await accessible_projects(user)}
        pids = pids + [i for i in current.project_ids if i not in allowed]
    clash = await db.domains.find_one({"name": name, "_id": {"$ne": ObjectId(domain_id)}})
    if clash:
        raise HTTPException(409, "Domínio já cadastrado")
    doc = await db.domains.find_one_and_update(
        {"_id": ObjectId(domain_id)},
        {"$set": {**body.model_dump(), "name": name, "project_ids": pids, "updated_at": now_iso()}},
        return_document=True,
    )
    await log(user, f"Domínio {name} atualizado", pids, "domain")
    return Domain.from_mongo(doc)


@api.delete("/domains/{domain_id}")
async def delete_domain(domain_id: str, user: User = Depends(get_current_user)):
    d = await find_scoped_domain(domain_id, user)
    await db.domains.delete_one({"_id": ObjectId(d.id)})
    await log(user, f"Domínio {d.name} removido", d.project_ids, "delete")
    return {"ok": True}


@api.get("/settings", response_model=SettingsIn)
async def get_settings(_: User = Depends(get_current_user)):
    doc = await db.settings.find_one({"key": "panel"})
    return SettingsIn.model_validate(doc or {})


@api.put("/settings", response_model=SettingsIn)
async def put_settings(body: SettingsIn, _: User = Depends(require_master)):
    await db.settings.update_one({"key": "panel"}, {"$set": body.model_dump()}, upsert=True)
    return body


# ---- Telegram Settings ----
from telegram import send_test_message as tg_test, invalidate_cache as tg_invalidate  # noqa: E402


@api.get("/settings/telegram")
async def get_telegram_settings(_: User = Depends(get_current_user)):
    doc = await db.settings.find_one({"key": "telegram"}) or {}
    bot_token = doc.get("bot_token") or os.environ.get("TELEGRAM_BOT_TOKEN", "")
    chat_id = doc.get("chat_id") or os.environ.get("TELEGRAM_CHAT_ID", "")
    enabled = doc.get("enabled", True)
    # Mask bot token for security (show only last 8 chars)
    masked_token = ""
    if bot_token:
        masked_token = "•" * max(0, len(bot_token) - 8) + bot_token[-8:] if len(bot_token) > 8 else bot_token
    return {"bot_token_masked": masked_token, "bot_token_set": bool(bot_token),
            "chat_id": chat_id, "enabled": enabled}


@api.put("/settings/telegram")
async def put_telegram_settings(body: TelegramSettingsIn, _: User = Depends(require_master)):
    update: dict = {"enabled": body.enabled}
    if body.chat_id:
        update["chat_id"] = body.chat_id.strip()
    if body.bot_token and not body.bot_token.startswith("•"):
        # Only update token if it's a real new value (not the masked one)
        update["bot_token"] = body.bot_token.strip()
    await db.settings.update_one({"key": "telegram"}, {"$set": update}, upsert=True)
    tg_invalidate()
    # Return updated settings
    doc = await db.settings.find_one({"key": "telegram"}) or {}
    bot_token = doc.get("bot_token") or os.environ.get("TELEGRAM_BOT_TOKEN", "")
    chat_id = doc.get("chat_id") or os.environ.get("TELEGRAM_CHAT_ID", "")
    masked_token = ""
    if bot_token:
        masked_token = "•" * max(0, len(bot_token) - 8) + bot_token[-8:] if len(bot_token) > 8 else bot_token
    return {"bot_token_masked": masked_token, "bot_token_set": bool(bot_token),
            "chat_id": chat_id, "enabled": doc.get("enabled", True)}


@api.post("/settings/telegram/test")
async def test_telegram(_: User = Depends(require_master)):
    doc = await db.settings.find_one({"key": "telegram"}) or {}
    bot_token = doc.get("bot_token") or os.environ.get("TELEGRAM_BOT_TOKEN", "")
    chat_id = doc.get("chat_id") or os.environ.get("TELEGRAM_CHAT_ID", "")
    if not bot_token or not chat_id:
        raise HTTPException(400, "Configure o Bot Token e o Chat ID antes de testar")
    result = await tg_test(bot_token, chat_id)
    if result.get("ok"):
        return {"ok": True, "message": "Mensagem de teste enviada com sucesso!"}
    raise HTTPException(400, f"Erro ao enviar: {result.get('description', 'Desconhecido')}")


from tracking import router as tracking_router  # noqa: E402  (needs the names defined above)
api.include_router(tracking_router)
from concurso import router as concurso_router  # noqa: E402
api.include_router(concurso_router)
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


async def seed():
    users = [(os.environ['ADMIN_EMAIL'].lower(), "donas", "Donas Master", "master", os.environ['ADMIN_PASSWORD'])]
    for uname in os.environ['SECONDARY_USERS'].split(','):
        users.append((None, uname.strip().lower(), uname.strip().capitalize(), "operador", os.environ['SECONDARY_PASSWORD']))
    for email, uname, name, role, pwd in users:
        existing = await db.users.find_one({"username": uname})
        new_hash = bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode()
        if existing:
            # Always sync password from env
            await db.users.update_one({"_id": existing["_id"]}, {"$set": {"password_hash": new_hash}})
            continue
        u = User(email=email, username=uname, name=name, role=role,
                 password_hash=new_hash)
        doc = u.to_mongo()
        if email is None:
            doc.pop("email")
        await db.users.insert_one(doc)
    operators = [str(d["_id"]) for d in await db.users.find({"role": "operador"}).to_list(100)]
    settings = await db.settings.find_one({"key": "panel"}) or {}
    # rename legacy projects (PDAX -> Projeto 1, BLING -> Projeto 2)
    renames = {
        "pdax": ("Projeto 1", "Integração do Projeto 1: ordens, tokens e rotas da API.",
                 {"https://api.pdax.donas.com.br": "https://api.projeto1.donas.com.br",
                  "https://hooks.donas.com.br/pdax": "https://hooks.donas.com.br/projeto1"}),
        "bling": ("Projeto 2", "Integração do Projeto 2: estoque, produtos e pedidos.",
                  {"https://hooks.donas.com.br/bling": "https://hooks.donas.com.br/projeto2"}),
    }
    for old_slug, (new_name, new_desc, url_map) in renames.items():
        old = await db.projects.find_one({"slug": old_slug})
        if not old or await db.projects.find_one({"slug": slugify(new_name)}):
            continue
        old_name = old.get("name")
        creds = old.get("credentials", [])
        for c in creds:
            if c.get("value") in url_map:
                c["value"] = url_map[c["value"]]
        await db.projects.update_one({"_id": old["_id"]}, {"$set": {
            "name": new_name, "slug": slugify(new_name), "description": new_desc,
            "credentials": creds, "updated_at": now_iso()}})
        await db.activity.update_many({"project_names": old_name}, {"$set": {"project_names.$": new_name}})
        async for a in db.activity.find({"message": {"$regex": old_name}}):
            await db.activity.update_one({"_id": a["_id"]}, {"$set": {"message": a["message"].replace(old_name, new_name).replace("Projeto Projeto", "Projeto")}})
    sample_domains = {
        "pdax.donas.com.br": ("projeto1.donas.com.br", "Rotas do Projeto 1"),
        "bling.donas.com.br": ("projeto2.donas.com.br", "Webhooks do Projeto 2"),
    }
    for old_dn, (new_dn, note) in sample_domains.items():
        if not await db.domains.find_one({"name": new_dn}):
            await db.domains.update_one({"name": old_dn}, {"$set": {"name": new_dn, "notes": note}})

    defaults = [
        ("Projeto 1", "Exchange · ordens e tokens", "#8B5CF6", "eye",
         "Integração do Projeto 1: ordens, tokens e rotas da API.",
         [("URL base da API", "URL", "https://api.projeto1.donas.com.br"), ("Webhook", "Webhook", settings.get("pdax_webhook") or "https://hooks.donas.com.br/projeto1")]),
        ("Projeto 2", "ERP · estoque e pedidos", "#EC4899", "city",
         "Integração do Projeto 2: estoque, produtos e pedidos.",
         [("Webhook", "Webhook", settings.get("bling_webhook") or "https://hooks.donas.com.br/projeto2")]),
    ]
    ids = {}
    for name, tagline, color, image, desc, creds in defaults:
        doc = await db.projects.find_one({"slug": slugify(name)})
        if not doc:
            p = Project(name=name, tagline=tagline, color=color, image=image, description=desc, member_ids=operators,
                        slug=slugify(name), created_at=now_iso(), updated_at=now_iso(),
                        credentials=[Credential(label=lbl, kind=k, value=v, updated_at=now_iso()) for lbl, k, v in creds])
            res = await db.projects.insert_one(p.to_mongo())
            ids[name] = str(res.inserted_id)
            await db.activity.insert_one(Activity(project_ids=[ids[name]], project_names=[name], user_name="Sistema",
                                                  kind="project", message=f"{name} adicionado ao painel", at=now_iso()).to_mongo())
        else:
            ids[name] = str(doc["_id"])

    # Seed concurso project
    concurso_name = "Concurso IBGE"
    concurso_slug = slugify(concurso_name)
    if not await db.projects.find_one({"slug": concurso_slug}):
        cp = Project(name=concurso_name, tagline="Concurso Público · inscrições e taxas",
                     color="#F59E0B", image="eye", template="concurso",
                     description="Concurso IBGE 2025: inscrições, pagamento de taxas e acompanhamento.",
                     member_ids=operators, slug=concurso_slug,
                     created_at=now_iso(), updated_at=now_iso())
        res = await db.projects.insert_one(cp.to_mongo())
        ids[concurso_name] = str(res.inserted_id)
        await db.activity.insert_one(Activity(project_ids=[ids[concurso_name]], project_names=[concurso_name],
                                              user_name="Sistema", kind="project",
                                              message=f"{concurso_name} adicionado ao painel", at=now_iso()).to_mongo())
    else:
        cdoc = await db.projects.find_one({"slug": concurso_slug})
        ids[concurso_name] = str(cdoc["_id"])
    # migrate legacy "integration" field on domains
    p1, p2 = ids["Projeto 1"], ids["Projeto 2"]
    legacy = {"PDAX": [p1], "BLING": [p2], "Ambos": [p1, p2]}
    async for d in db.domains.find({"integration": {"$exists": True}}):
        await db.domains.update_one({"_id": d["_id"]}, {"$set": {"project_ids": legacy.get(d["integration"], [])}, "$unset": {"integration": ""}})
    if await db.domains.count_documents({}) == 0:
        samples = [
            ("api.donas.com.br", "Produção", ["Projeto 1", "Projeto 2"], True, True, "Gateway principal"),
            ("projeto1.donas.com.br", "Produção", ["Projeto 1"], True, True, "Rotas do Projeto 1"),
            ("projeto2.donas.com.br", "Produção", ["Projeto 2"], True, True, "Webhooks do Projeto 2"),
            ("hml.donas.com.br", "Homologação", ["Projeto 1", "Projeto 2"], False, False, "Ambiente de testes"),
        ]
        for n, env, projs, ssl, active, notes in samples:
            d = Domain(name=n, environment=env, project_ids=[ids[x] for x in projs], ssl=ssl, active=active, notes=notes,
                       created_at=now_iso(), updated_at=now_iso())
            await db.domains.insert_one(d.to_mongo())


@app.on_event("startup")
async def startup():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    await seed()


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
