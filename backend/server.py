import asyncio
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
    "domains": [IndexModel([("name", ASCENDING)], name="name", unique=True)],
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


class DomainIn(BaseModel):
    name: str = Field(min_length=3, max_length=253)
    environment: Literal["Produção", "Homologação"] = "Produção"
    integration: Literal["PDAX", "BLING", "Ambos"] = "Ambos"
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


class SettingsIn(BaseModel):
    panel_name: str = "Donas API Panel connected"
    timezone: str = "America/Sao_Paulo"
    pdax_webhook: str = ""
    bling_webhook: str = ""
    notifications: bool = True
    compact: bool = False


class LoginIn(BaseModel):
    identifier: str
    password: str


class PasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def user_out(u: User) -> UserOut:
    return UserOut(id=u.id, email=u.email, username=u.username, name=u.name, role=u.role)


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
    return {"token": token, "user": user_out(user)}


@api.get("/auth/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)):
    return user_out(user)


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
    return [user_out(User.from_mongo(d)) for d in docs]


@api.get("/domains", response_model=list[Domain])
async def list_domains(_: User = Depends(get_current_user)):
    docs = await db.domains.find().sort("created_at", -1).to_list(500)
    return [Domain.from_mongo(d) for d in docs]


@api.post("/domains", response_model=Domain)
async def create_domain(body: DomainIn, _: User = Depends(get_current_user)):
    name = body.name.strip().lower()
    if await db.domains.find_one({"name": name}):
        raise HTTPException(409, "Domínio já cadastrado")
    d = Domain(**{**body.model_dump(), "name": name}, created_at=now_iso(), updated_at=now_iso())
    res = await db.domains.insert_one(d.to_mongo())
    d.id = str(res.inserted_id)
    return d


@api.put("/domains/{domain_id}", response_model=Domain)
async def update_domain(domain_id: str, body: DomainIn, _: User = Depends(get_current_user)):
    name = body.name.strip().lower()
    if not ObjectId.is_valid(domain_id):
        raise HTTPException(404, "Domínio não encontrado")
    clash = await db.domains.find_one({"name": name, "_id": {"$ne": ObjectId(domain_id)}})
    if clash:
        raise HTTPException(409, "Domínio já cadastrado")
    doc = await db.domains.find_one_and_update(
        {"_id": ObjectId(domain_id)},
        {"$set": {**body.model_dump(), "name": name, "updated_at": now_iso()}},
        return_document=True,
    )
    if not doc:
        raise HTTPException(404, "Domínio não encontrado")
    return Domain.from_mongo(doc)


@api.delete("/domains/{domain_id}")
async def delete_domain(domain_id: str, _: User = Depends(get_current_user)):
    if not ObjectId.is_valid(domain_id):
        raise HTTPException(404, "Domínio não encontrado")
    res = await db.domains.delete_one({"_id": ObjectId(domain_id)})
    if not res.deleted_count:
        raise HTTPException(404, "Domínio não encontrado")
    return {"ok": True}


@api.get("/settings", response_model=SettingsIn)
async def get_settings(_: User = Depends(get_current_user)):
    doc = await db.settings.find_one({"key": "panel"})
    return SettingsIn.model_validate(doc or {})


@api.put("/settings", response_model=SettingsIn)
async def put_settings(body: SettingsIn, _: User = Depends(require_master)):
    await db.settings.update_one({"key": "panel"}, {"$set": body.model_dump()}, upsert=True)
    return body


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
        if await db.users.find_one({"username": uname}):
            continue
        u = User(email=email, username=uname, name=name, role=role,
                 password_hash=bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode())
        doc = u.to_mongo()
        if email is None:
            doc.pop("email")
        await db.users.insert_one(doc)
    if await db.domains.count_documents({}) == 0:
        samples = [
            ("api.donas.com.br", "Produção", "Ambos", True, True, "Gateway principal"),
            ("pdax.donas.com.br", "Produção", "PDAX", True, True, "Rotas PDAX"),
            ("bling.donas.com.br", "Produção", "BLING", True, True, "Webhooks do Bling"),
            ("hml.donas.com.br", "Homologação", "Ambos", False, False, "Ambiente de testes"),
        ]
        for n, env, integ, ssl, active, notes in samples:
            d = Domain(name=n, environment=env, integration=integ, ssl=ssl, active=active, notes=notes,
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
