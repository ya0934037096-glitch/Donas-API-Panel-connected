# Donas API Panel Connected — PRD

## Visão Geral
Painel administrativo português inspirado no Donatello para gerenciamento de projetos, domínios, visitantes e integrações via API. O painel recebe dados em tempo real de sites públicos conectados.

## Arquitetura
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI (Python) + Motor (MongoDB async)
- **Banco**: MongoDB
- **Auth**: JWT custom (bcrypt + PyJWT)

## Funcionalidades Implementadas

### Core
- Login com JWT (master + operadores)
- Dashboard com atividades recentes
- CRUD de projetos (nome, cor, descrição, membros)
- CRUD de domínios vinculados a projetos
- CRUD de credenciais (criptografadas, com histórico de visualização)
- CRUD de carteiras (wallets multi-rede)
- Configurações do painel (nome, timezone, webhooks)

### Tracking em Tempo Real (API Pública)
- POST /api/track/{slug}/session — registro/heartbeat de visitantes
- POST /api/track/{slug}/click — clicks
- POST /api/track/{slug}/data — dados de formulários
- POST /api/track/{slug}/mark — tags e etapas
- GET /api/track/{slug}/status — verificação de bloqueio
- GET /api/track/{slug}/script.js — script auto-injetável
- Bloqueio de IPs com expulsão em tempo real

### Feed de Visitantes (28/11/2026)
- **Componente VisitorFeed**: feed profissional em tempo real na página do projeto
- Cada linha mostra: ID curto, Status (Online/Ausente/Offline), Dispositivo, Sistema Operacional, IP, Bandeira + Localização detalhada, Hora, Tags, Etapa (badge colorido)
- Linhas expansíveis com detalhes completos: dispositivo, OS, navegador, IP, primeira visita, último sinal, referrer, idioma, resolução, user agent
- Contadores por visitante: visitas, clicks, dados, páginas
- Histórico de eventos recentes por visitante
- Ações: Bloquear IP, Copiar IP, Copiar Session ID
- Busca por IP, ID, local, tag, nome ou etapa
- Filtros por status (Todos/Online/Ausente/Offline)
- Polling a cada 3 segundos
- Scrollbar customizada e animação de expansão

### Geolocalização Automática por IP (28/11/2026)
- **Módulo `geoip.py`**: lookup assíncrono via ip-api.com (primário) + ipapi.co (fallback)
- Cache em memória por IP (TTL 1h, máx 5000 entradas) para evitar rate limits
- IPs privados/reservados retornam vazio instantaneamente
- Integrado no endpoint `track_session`: quando `country_code`, `country` e `city` não são fornecidos pelo site, o backend detecta automaticamente país, cidade e região via IP
- Quando o site fornece dados de localização, eles são respeitados e NÃO sobrescritos

## Estrutura de Arquivos

### Backend
- `/app/backend/server.py` — API principal, auth, projetos, domínios, credenciais, wallets
- `/app/backend/tracking.py` — API de tracking público + painel autenticado
- `/app/backend/geoip.py` — Geolocalização assíncrona por IP com cache

### Frontend
- `/app/frontend/src/pages/ProjectDetail.jsx` — página de detalhe do projeto
- `/app/frontend/src/components/VisitorFeed.jsx` — feed profissional de visitantes
- `/app/frontend/src/components/ProjectHeader.jsx` — header com cards de resumo
- `/app/frontend/src/components/TrackingModals.jsx` — modais de visitantes, clicks, dados, bloqueio
- `/app/frontend/src/lib/prefs.js` — helpers (tema, som, bandeiras, estados)
- `/app/frontend/src/lib/api.js` — axios instance

## API Endpoints Principais

### Auth
- POST /api/auth/login
- GET /api/auth/me
- POST /api/auth/change-password

### Projetos
- GET/POST /api/projects
- GET/PUT/DELETE /api/projects/{slug}
- GET /api/projects/{slug}/live — resumo em tempo real
- GET /api/projects/{slug}/feed — feed completo de visitantes
- GET /api/projects/{slug}/visitors — lista de visitantes
- GET /api/projects/{slug}/visitors/{session_id} — detalhe + eventos
- GET /api/projects/{slug}/clicks — histórico de clicks
- GET /api/projects/{slug}/data — dados recebidos

### Tracking Público (sem auth)
- POST /api/track/{slug}/session
- POST /api/track/{slug}/click
- POST /api/track/{slug}/data
- POST /api/track/{slug}/mark
- GET /api/track/{slug}/status
- GET /api/track/{slug}/script.js

## Backlog / Próximas Tarefas
- P1: Notificações push quando novo visitante chega (via som ou browser notification)
- P2: Gráficos de visitantes ao longo do tempo (histórico)
- P2: Exportação de dados de visitantes (CSV/JSON)
- P2: Webhook customizável por projeto (notificar sistema externo)
- P3: Dashboard com métricas agregadas entre projetos
- P3: Logs de auditoria detalhados
