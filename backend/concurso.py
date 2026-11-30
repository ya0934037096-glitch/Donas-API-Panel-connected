"""Concurso module — candidate inscriptions, dashboard KPIs, funnel analytics, activity feed.

Public ingest (extends tracking):
  Concurso projects intercept /api/track/{slug}/data to create/update candidates.

Panel (auth):
  GET  /api/projects/{slug}/candidates       — list with filters
  GET  /api/projects/{slug}/candidates/{id}   — single candidate detail
  DELETE /api/projects/{slug}/candidates/{id} — remove candidate
  POST /api/projects/{slug}/candidates/{id}/status — update PIX status
  GET  /api/projects/{slug}/concurso/dashboard — KPIs + funnel
  GET  /api/projects/{slug}/concurso/activity  — real-time activity feed
  GET  /api/projects/{slug}/concurso/analytics — device breakdown + top locations
  DELETE /api/projects/{slug}/concurso/reset   — reset all KPIs/candidates
"""
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from server import db, User, get_current_user, require_master, get_project_or_404, now_iso

router = APIRouter()

# ───────── helpers ─────────
CANDIDATE_STATUSES = ["aguardando_pagamento", "pix_gerado", "pix_copiado", "pix_baixado"]
STATUS_LABELS = {
    "aguardando_pagamento": "Aguardando pagamento",
    "pix_gerado": "PIX gerado",
    "pix_copiado": "PIX copiado",
    "pix_baixado": "PIX baixado",
}
# Status ordering for funnel (higher = further in funnel)
STATUS_ORDER = {s: i for i, s in enumerate(CANDIDATE_STATUSES)}


def _candidate_out(c: dict) -> dict:
    return {
        "id": c.get("id", ""),
        "session_id": c.get("session_id", ""),
        "name": c.get("name", ""),
        "cpf": c.get("cpf", ""),
        "cargo": c.get("cargo", ""),
        "email": c.get("email", ""),
        "uf": c.get("uf", ""),
        "uf_prova": c.get("uf_prova", ""),
        "protocolo": c.get("protocolo", ""),
        "concurso_nome": c.get("concurso_nome", ""),
        "value": c.get("value", 0),
        "status": c.get("status", "aguardando_pagamento"),
        "status_label": STATUS_LABELS.get(c.get("status", ""), c.get("status", "")),
        "device": c.get("device", ""),
        "ip": c.get("ip", ""),
        "country": c.get("country", ""),
        "country_code": c.get("country_code", ""),
        "city": c.get("city", ""),
        "region": c.get("region", ""),
        "doc_type": c.get("doc_type", ""),
        "doc_frente_url": c.get("doc_frente_url", ""),
        "doc_verso_url": c.get("doc_verso_url", ""),
        "created_at": c.get("created_at", ""),
        "updated_at": c.get("updated_at", ""),
    }


# ───────── candidate ingestion (called from tracking.py) ─────────
# Field name mappings from form data
NAME_KEYS = {"name", "nome", "candidato", "fullname", "full_name", "nome_completo"}
CPF_KEYS = {"cpf", "documento", "doc", "cpf_cnpj"}
CARGO_KEYS = {"cargo", "funcao", "role", "position", "vaga", "concurso"}
VALUE_KEYS = {"value", "valor", "preco", "price", "amount", "taxa"}
STATUS_KEYS = {"status", "pix_status", "payment_status", "pagamento"}
EMAIL_KEYS = {"email", "e_mail", "mail", "correio"}
UF_KEYS = {"uf", "estado", "state"}
UF_PROVA_KEYS = {"uf_prova", "ufprova", "estado_prova"}
PROTOCOLO_KEYS = {"protocolo", "protocol", "numero_inscricao", "inscricao"}
CONCURSO_NOME_KEYS = {"concurso_nome", "concursonome", "nome_concurso", "edital"}
DOC_TYPE_KEYS = {"doc_type", "doctype", "tipo_doc", "tipo_documento", "document_type"}
DOC_FRENTE_KEYS = {"doc_frente", "docfrente", "frente", "front", "documento_frente", "foto_frente"}
DOC_VERSO_KEYS = {"doc_verso", "docverso", "verso", "back", "documento_verso", "foto_verso"}


def _extract_field(fields: dict, keys: set) -> str:
    for k, v in fields.items():
        kl = k.lower().strip().replace("-", "").replace("_", "")
        if any(ek in kl for ek in keys):
            return str(v).strip()[:300]
    return ""


async def process_concurso_data(project_id: str, project_name: str, session_id: str, fields: dict, ip: str, device: str, country: str, country_code: str, city: str, region: str):
    """Called from tracking._event when project template is 'concurso' and kind is 'data'."""
    name = _extract_field(fields, NAME_KEYS)
    cpf = _extract_field(fields, CPF_KEYS)
    cargo = _extract_field(fields, CARGO_KEYS)
    value_str = _extract_field(fields, VALUE_KEYS)
    status_str = _extract_field(fields, STATUS_KEYS)
    email = _extract_field(fields, EMAIL_KEYS)
    uf = _extract_field(fields, UF_KEYS)
    uf_prova = _extract_field(fields, UF_PROVA_KEYS)
    protocolo = _extract_field(fields, PROTOCOLO_KEYS)
    concurso_nome = _extract_field(fields, CONCURSO_NOME_KEYS)
    doc_type = _extract_field(fields, DOC_TYPE_KEYS)
    doc_frente = _extract_field(fields, DOC_FRENTE_KEYS)
    doc_verso = _extract_field(fields, DOC_VERSO_KEYS)

    # Parse value
    value = 0.0
    if value_str:
        try:
            value = float(value_str.replace("R$", "").replace(".", "").replace(",", ".").strip())
        except (ValueError, TypeError):
            value = 0.0

    # Parse status
    status = "aguardando_pagamento"
    if status_str:
        sl = status_str.lower().replace(" ", "_").replace("-", "_")
        for s in CANDIDATE_STATUSES:
            if s in sl or sl in s:
                status = s
                break

    now = now_iso()

    # Try to find existing candidate by session_id or cpf
    existing = None
    if cpf:
        existing = await db.candidates.find_one({"project_id": project_id, "cpf": cpf})
    if not existing and session_id:
        existing = await db.candidates.find_one({"project_id": project_id, "session_id": session_id})

    if existing:
        # Update existing candidate
        update = {"updated_at": now}
        if name:
            update["name"] = name
        if cpf:
            update["cpf"] = cpf
        if cargo:
            update["cargo"] = cargo
        if email:
            update["email"] = email
        if uf:
            update["uf"] = uf
        if uf_prova:
            update["uf_prova"] = uf_prova
        if protocolo:
            update["protocolo"] = protocolo
        if concurso_nome:
            update["concurso_nome"] = concurso_nome
        if doc_type:
            update["doc_type"] = doc_type
        if doc_frente:
            update["doc_frente_url"] = doc_frente
        if doc_verso:
            update["doc_verso_url"] = doc_verso
        if value > 0:
            update["value"] = value
        if status_str:
            # Only advance status, never go backwards
            current_order = STATUS_ORDER.get(existing.get("status", ""), 0)
            new_order = STATUS_ORDER.get(status, 0)
            if new_order >= current_order:
                update["status"] = status
        if ip:
            update["ip"] = ip
        if device:
            update["device"] = device
        await db.candidates.update_one({"_id": existing["_id"]}, {"$set": update})
    else:
        # Create new candidate
        if not name and not cpf:
            return  # Need at least name or cpf to create
        candidate = {
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "session_id": session_id,
            "name": name,
            "cpf": cpf,
            "cargo": cargo,
            "email": email,
            "uf": uf,
            "uf_prova": uf_prova,
            "protocolo": protocolo or str(datetime.now(timezone.utc).year) + str(uuid.uuid4().hex[:7]),
            "concurso_nome": concurso_nome,
            "value": value,
            "status": status,
            "device": device.lower() if device else "",
            "ip": ip,
            "country": country,
            "country_code": country_code,
            "city": city,
            "region": region,
            "doc_type": doc_type,
            "doc_frente_url": doc_frente,
            "doc_verso_url": doc_verso,
            "created_at": now,
            "updated_at": now,
        }
        await db.candidates.insert_one(candidate)

    # Log activity
    action = "inscricao"
    if status_str and status != "aguardando_pagamento":
        action = status
    await db.concurso_activity.insert_one({
        "id": str(uuid.uuid4()),
        "project_id": project_id,
        "session_id": session_id,
        "action": action,
        "name": name,
        "device": device.lower() if device else "",
        "ip": ip,
        "city": city,
        "region": region,
        "country_code": country_code,
        "at": now,
    })


# ───────── Panel endpoints ─────────

@router.get("/projects/{slug}/candidates")
async def list_candidates(
    slug: str,
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    q: Optional[str] = None,
    user: User = Depends(get_current_user),
):
    p = await get_project_or_404(slug, user)
    query = {"project_id": p.id}

    if status and status in CANDIDATE_STATUSES:
        query["status"] = status

    if date_from:
        query.setdefault("created_at", {})["$gte"] = date_from
    if date_to:
        query.setdefault("created_at", {})["$lte"] = date_to + "T23:59:59"

    docs = await db.candidates.find(query, {"_id": 0}).sort("created_at", -1).to_list(5000)

    # Search filter
    if q:
        ql = q.lower()
        docs = [d for d in docs if ql in (d.get("name", "") + d.get("cpf", "")).lower()]

    return [_candidate_out(d) for d in docs]


@router.delete("/projects/{slug}/candidates/{candidate_id}")
async def delete_candidate(slug: str, candidate_id: str, user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    result = await db.candidates.delete_one({"project_id": p.id, "id": candidate_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Candidato não encontrado")
    return {"ok": True, "deleted": True}


@router.post("/projects/{slug}/candidates/{candidate_id}/status")
async def update_candidate_status(slug: str, candidate_id: str, body: dict, user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    new_status = body.get("status", "")
    if new_status not in CANDIDATE_STATUSES:
        raise HTTPException(400, f"Status inválido. Use: {', '.join(CANDIDATE_STATUSES)}")
    result = await db.candidates.update_one(
        {"project_id": p.id, "id": candidate_id},
        {"$set": {"status": new_status, "updated_at": now_iso()}}
    )
    if result.matched_count == 0:
        raise HTTPException(404, "Candidato não encontrado")
    return {"ok": True}


@router.get("/projects/{slug}/concurso/dashboard")
async def concurso_dashboard(slug: str, user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    pid = p.id

    # Total access count from visitor_sessions
    total_acessos = await db.visitor_sessions.count_documents({"project_id": pid})

    # Candidates
    candidates = await db.candidates.find({"project_id": pid}, {"_id": 0}).to_list(10000)
    total_inscricoes = len(candidates)

    # Funnel counts and values
    pix_gerado_count = 0
    pix_copiado_count = 0
    pix_baixado_count = 0
    valor_total = 0.0
    valor_copiado = 0.0
    valor_baixado = 0.0

    for c in candidates:
        status = c.get("status", "")
        val = c.get("value", 0) or 0
        order = STATUS_ORDER.get(status, 0)

        if order >= STATUS_ORDER["pix_gerado"]:
            pix_gerado_count += 1
            valor_total += val
        if order >= STATUS_ORDER["pix_copiado"]:
            pix_copiado_count += 1
            valor_copiado += val
        if order >= STATUS_ORDER["pix_baixado"]:
            pix_baixado_count += 1
            valor_baixado += val

    # Funnel data
    funnel = [
        {"label": "Acessos ao site", "count": total_acessos, "pct": None, "dropped": None},
        {"label": "Inscrições finalizadas", "count": total_inscricoes,
         "pct": round(total_inscricoes / total_acessos * 100, 1) if total_acessos else 0,
         "dropped": total_acessos - total_inscricoes},
        {"label": "PIX gerado", "count": pix_gerado_count,
         "pct": round(pix_gerado_count / total_inscricoes * 100, 1) if total_inscricoes else 0,
         "dropped": total_inscricoes - pix_gerado_count},
        {"label": "PIX copiado", "count": pix_copiado_count,
         "pct": round(pix_copiado_count / pix_gerado_count * 100, 1) if pix_gerado_count else 0,
         "dropped": pix_gerado_count - pix_copiado_count},
        {"label": "PIX baixado", "count": pix_baixado_count,
         "pct": round(pix_baixado_count / pix_copiado_count * 100, 1) if pix_copiado_count else 0,
         "dropped": None},
    ]

    # Conversion rates
    conv_insc_pix = round(pix_gerado_count / total_inscricoes * 100, 1) if total_inscricoes else 0
    conv_pix_baixado = round(pix_baixado_count / pix_gerado_count * 100, 1) if pix_gerado_count else 0
    conv_geral = round(pix_baixado_count / total_acessos * 100, 2) if total_acessos else 0

    return {
        "acessos": total_acessos,
        "inscricoes": total_inscricoes,
        "pix_gerado_count": pix_gerado_count,
        "pix_copiado_count": pix_copiado_count,
        "pix_baixado_count": pix_baixado_count,
        "valor_total": valor_total,
        "valor_copiado": valor_copiado,
        "valor_baixado": valor_baixado,
        "funnel": funnel,
        "conversions": {
            "insc_pix": conv_insc_pix,
            "pix_baixado": conv_pix_baixado,
            "geral": conv_geral,
        },
    }


@router.get("/projects/{slug}/concurso/activity")
async def concurso_activity(slug: str, limit: int = Query(default=30, le=100), user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    # Combine visitor access events and concurso-specific events
    activities = []

    # Get recent visitor sessions (access events)
    sessions = await db.visitor_sessions.find(
        {"project_id": p.id},
        {"_id": 0, "session_id": 1, "device": 1, "city": 1, "region": 1, "country_code": 1, "first_seen": 1}
    ).sort("first_seen", -1).to_list(limit)

    for s in sessions:
        device = (s.get("device") or "desktop").lower()
        loc = ", ".join(filter(None, [s.get("city", ""), s.get("region", "")]))
        activities.append({
            "type": "acesso",
            "label": f"Novo acesso {device}",
            "device": device,
            "location": loc,
            "at": s.get("first_seen", ""),
        })

    # Get concurso-specific events
    events = await db.concurso_activity.find(
        {"project_id": p.id}, {"_id": 0}
    ).sort("at", -1).to_list(limit)

    action_labels = {
        "inscricao": "Inscrição finalizada",
        "pix_gerado": "PIX gerado",
        "pix_copiado": "PIX copiado",
        "pix_baixado": "Comprovante baixado",
    }
    for e in events:
        action = e.get("action", "")
        name = e.get("name", "")
        activities.append({
            "type": action,
            "label": f"{action_labels.get(action, action)} - {name}" if name else action_labels.get(action, action),
            "device": (e.get("device") or "").lower(),
            "location": ", ".join(filter(None, [e.get("city", ""), e.get("region", "")])),
            "at": e.get("at", ""),
        })

    # Sort all by time descending
    activities.sort(key=lambda x: x.get("at", ""), reverse=True)
    return activities[:limit]


@router.get("/projects/{slug}/concurso/analytics")
async def concurso_analytics(slug: str, period: str = Query(default="24h"), user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    pid = p.id

    # Device breakdown per funnel stage
    sessions = await db.visitor_sessions.find({"project_id": pid}, {"_id": 0, "device": 1}).to_list(10000)
    candidates = await db.candidates.find({"project_id": pid}, {"_id": 0}).to_list(10000)

    desktop_access = sum(1 for s in sessions if (s.get("device") or "").lower() in ("desktop", ""))
    mobile_access = sum(1 for s in sessions if (s.get("device") or "").lower() in ("mobile",))

    stages_device = [
        {"label": "Acessos ao site", "desktop": desktop_access, "mobile": mobile_access},
    ]

    for status_key, status_label in [
        ("aguardando_pagamento", "Inscrições finalizadas"),
        ("pix_gerado", "PIX gerado"),
        ("pix_copiado", "PIX copiado"),
        ("pix_baixado", "PIX baixado"),
    ]:
        order = STATUS_ORDER.get(status_key, 0)
        filtered = [c for c in candidates if STATUS_ORDER.get(c.get("status", ""), 0) >= order]
        d = sum(1 for c in filtered if (c.get("device") or "").lower() in ("desktop", ""))
        m = sum(1 for c in filtered if (c.get("device") or "").lower() in ("mobile",))
        stages_device.append({"label": status_label, "desktop": d, "mobile": m})

    # Top locations
    loc_counts = {}
    for s in sessions:
        city = s.get("city", "")
        region = s.get("region", "")
        if city:
            key = f"{city}|{region}"
            loc_counts[key] = loc_counts.get(key, 0) + 1
    top_locations = sorted(
        [{"city": k.split("|")[0], "region": k.split("|")[1] if "|" in k else "", "count": v} for k, v in loc_counts.items()],
        key=lambda x: x["count"], reverse=True
    )[:10]

    # Activity chart data (hourly buckets for last 24h or daily for 7d)
    now = datetime.now(timezone.utc)
    if period == "1h":
        buckets = 12
        delta = timedelta(minutes=5)
        start = now - timedelta(hours=1)
        fmt = "%H:%M"
    elif period == "7d":
        buckets = 7
        delta = timedelta(days=1)
        start = now - timedelta(days=7)
        fmt = "%d/%m"
    else:  # 24h
        buckets = 24
        delta = timedelta(hours=1)
        start = now - timedelta(hours=24)
        fmt = "%H:00"

    chart_data = []
    for i in range(buckets):
        t = start + delta * i
        t_end = t + delta
        t_str = t.strftime(fmt)

        # Count sessions in this bucket
        access_count = 0
        for s in sessions:
            fs = s.get("first_seen", "")
            if fs:
                try:
                    dt = datetime.fromisoformat(fs.replace("Z", "+00:00"))
                    if t <= dt < t_end:
                        access_count += 1
                except (ValueError, TypeError):
                    pass

        # Count inscriptions in this bucket
        insc_count = 0
        for c in candidates:
            ca = c.get("created_at", "")
            if ca:
                try:
                    dt = datetime.fromisoformat(ca.replace("Z", "+00:00"))
                    if t <= dt < t_end:
                        insc_count += 1
                except (ValueError, TypeError):
                    pass

        chart_data.append({"time": t_str, "acessos": access_count, "inscricoes": insc_count})

    return {
        "device_breakdown": stages_device,
        "top_locations": top_locations,
        "chart": chart_data,
    }


@router.delete("/projects/{slug}/concurso/reset")
async def reset_concurso(slug: str, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    await db.candidates.delete_many({"project_id": p.id})
    await db.concurso_activity.delete_many({"project_id": p.id})
    return {"ok": True}


# ───────── Candidate detail ─────────

@router.get("/projects/{slug}/candidates/{candidate_id}")
async def get_candidate(slug: str, candidate_id: str, user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    doc = await db.candidates.find_one({"project_id": p.id, "id": candidate_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Candidato não encontrado")
    return _candidate_out(doc)


# ───────── Bulk clear candidates ─────────

@router.delete("/projects/{slug}/candidates")
async def clear_all_candidates(slug: str, user: User = Depends(require_master)):
    p = await get_project_or_404(slug, user)
    result = await db.candidates.delete_many({"project_id": p.id})
    await db.concurso_activity.delete_many({"project_id": p.id})
    return {"ok": True, "deleted": result.deleted_count}


# ───────── Concurso Settings (PIX + Telegram per project) ─────────

class ConcursoSettingsIn(BaseModel):
    pix_key: Optional[str] = ""
    pix_beneficiario: Optional[str] = ""
    pix_cidade: Optional[str] = ""
    telegram_bot_token: Optional[str] = ""
    telegram_chat_id: Optional[str] = ""
    telegram_enabled: Optional[bool] = False


@router.get("/projects/{slug}/concurso/settings")
async def get_concurso_settings(slug: str, user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    doc = await db.concurso_settings.find_one({"project_id": p.id}, {"_id": 0})
    if not doc:
        return {
            "project_id": p.id,
            "pix_key": "",
            "pix_beneficiario": "",
            "pix_cidade": "",
            "telegram_bot_token": "",
            "telegram_chat_id": "",
            "telegram_enabled": False,
        }
    # Mask bot token for display
    token = doc.get("telegram_bot_token", "")
    if token and len(token) > 10:
        doc["telegram_bot_token_masked"] = token[:8] + "..." + token[-4:]
    else:
        doc["telegram_bot_token_masked"] = token
    return doc


@router.put("/projects/{slug}/concurso/settings")
async def update_concurso_settings(slug: str, body: ConcursoSettingsIn, user: User = Depends(get_current_user)):
    p = await get_project_or_404(slug, user)
    data = body.dict()
    data["project_id"] = p.id
    data["updated_at"] = now_iso()
    await db.concurso_settings.update_one(
        {"project_id": p.id},
        {"$set": data},
        upsert=True,
    )
    return {"ok": True}


@router.post("/projects/{slug}/concurso/settings/test-telegram")
async def test_telegram(slug: str, user: User = Depends(get_current_user)):
    """Send a test message to the configured Telegram bot."""
    import httpx
    p = await get_project_or_404(slug, user)
    doc = await db.concurso_settings.find_one({"project_id": p.id})
    if not doc:
        raise HTTPException(400, "Configurações não encontradas. Salve primeiro.")
    token = doc.get("telegram_bot_token", "")
    chat_id = doc.get("telegram_chat_id", "")
    if not token or not chat_id:
        raise HTTPException(400, "Bot Token e Chat ID são obrigatórios.")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                f"https://api.telegram.org/bot{token}/sendMessage",
                json={"chat_id": chat_id, "text": f"✅ Teste de conexão do painel {p.name} realizado com sucesso!", "parse_mode": "HTML"},
            )
            if resp.status_code != 200:
                raise HTTPException(400, f"Telegram retornou erro: {resp.text}")
    except httpx.TimeoutException:
        raise HTTPException(400, "Timeout ao conectar com Telegram.")
    except Exception as e:
        raise HTTPException(400, f"Erro: {str(e)}")
    return {"ok": True, "message": "Mensagem de teste enviada!"}


# ───────── Documents listing ─────────

@router.get("/projects/{slug}/concurso/documents")
async def list_documents(slug: str, q: Optional[str] = None, user: User = Depends(get_current_user)):
    """List candidates that have documents attached."""
    p = await get_project_or_404(slug, user)
    query = {
        "project_id": p.id,
        "$or": [
            {"doc_frente_url": {"$exists": True, "$ne": ""}},
            {"doc_verso_url": {"$exists": True, "$ne": ""}},
            {"doc_type": {"$exists": True, "$ne": ""}},
        ]
    }
    docs = await db.candidates.find(query, {"_id": 0}).sort("created_at", -1).to_list(5000)
    if q:
        ql = q.lower()
        docs = [d for d in docs if ql in (d.get("name", "") + d.get("cpf", "")).lower()]
    return [{
        "id": d.get("id", ""),
        "name": d.get("name", ""),
        "cpf": d.get("cpf", ""),
        "doc_type": d.get("doc_type", ""),
        "doc_frente_url": d.get("doc_frente_url", ""),
        "doc_verso_url": d.get("doc_verso_url", ""),
    } for d in docs]
