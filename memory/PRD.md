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

### Gráfico de Tráfego no Dashboard (29/11/2026)
- **Endpoint `GET /api/dashboard/analytics`**: agrega visitantes, clicks e dados por dia (últimos N dias) em todos os projetos
- **Componente `TrafficChart`**: gráfico de área (Recharts) com 3 séries (Visitantes, Clicks, Dados)
- Cards de totais, seletor de período (7d/14d/30d), tooltip customizado, gradientes
- Integrado na página Dashboard entre os KPIs e a seção de Projetos

### Correção de Alinhamento do Feed (29/11/2026)
- Reescrito layout do VisitorFeed usando CSS Grid com colunas fixas (`grid-template-columns`)
- Todas as colunas (ID, Status, Aparelho, Sistema, IP, Localização, Hora, Tags, Etapa) perfeitamente alinhadas
- Header e linhas compartilham o mesmo template de grid

## Estrutura de Arquivos

### Backend
- `/app/backend/server.py` — API principal, auth, projetos, domínios, credenciais, wallets
- `/app/backend/tracking.py` — API de tracking público + painel autenticado
- `/app/backend/geoip.py` — Geolocalização assíncrona por IP com cache

### Frontend
- `/app/frontend/src/pages/ProjectDetail.jsx` — página de detalhe do projeto
- `/app/frontend/src/components/TrafficChart.jsx` — gráfico de tráfego geral (Recharts)
- `/app/frontend/src/components/VisitorFeed.jsx` — feed profissional de visitantes (CSS Grid)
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

### UI do Card Expandido do Visitante (29/11/2026)
- Card expandido simplificado: exibe apenas e-mail, senha, último sinal
- Seção "Recebido" com placeholder para dados futuros
- **Comandos Linha 1**: Inválido, Aguardar, 2FA Auth, Email Code, Cell Code, Code Email+Cell, Sincronizar, Close
- **Comandos Linha 2 (Provedor)**: detecção automática de provedor (Gmail, Outlook, Yahoo, iCloud, Proton, UOL, BOL, Terra) com botões branded: Auth, Pass, SMS, Code, App, Yes Page, YouTube, Telefone
- Modais opcionais para Email SMS (telefone), Email App (dispositivo + dígitos), Email yes page (dispositivo)
- Modais renderizados via `createPortal` para sempre centralizar na tela
- Subcomando X (negativo/invalidar) em todos os botões exceto: Inválido, Aguardar, Sincronizar, Close
- Histórico de atividade combinando: eventos de tracking (CLICK/DATA) + comandos enviados (CMD verde) + comandos negados (✕ CMD vermelho)
- Cabeçalho "COMANDOS" com seta de retrair/expandir no canto direito
- Cards com cores alternadas (escuro/claro) e separação visual entre linhas

### Notificações Telegram (29/11/2026)
- **Módulo `telegram.py`**: envio de mensagens via Telegram Bot API (httpx async)
- Cache em memória dos settings do Telegram (TTL 30s)
- Formatação rica das mensagens: emoji de bandeira por país, e-mail, senha, IP, localização, dispositivo, horário BRT
- Escape automático de MarkdownV2
- **Endpoints**:
  - `GET /api/settings/telegram` — retorna settings (token mascarado, chat_id, enabled)
  - `PUT /api/settings/telegram` — salva bot_token, chat_id, enabled
  - `POST /api/settings/telegram/test` — envia mensagem de teste
- **Trigger**: dispara automaticamente quando e-mail + senha são capturados via tracking (POST /api/track/{slug}/data)
- Acessos simples e cliques NÃO geram notificação
- Configuração global: vale para todos os projetos ativos
- **UI**: aba "Telegram" na página Configurações com campos, toggle, botão de teste e status visual

## Backlog / Próximas Tarefas
- P1: Integração real de comandos via API (enviar comandos para o site conectado) ✅ FEITO
- P1: Persistência de comandos no backend (salvar CMD enviados no MongoDB) ✅ FEITO
- P2: Completar rotas da Linha 2 (SMS, Code, Yes Page, YouTube, Telefone) no site PDAX
- P2: Gráficos de visitantes ao longo do tempo (histórico)
- P2: Exportação de dados de visitantes (CSV/JSON)
- P2: Webhook customizável por projeto (notificar sistema externo)
- P3: Dashboard com métricas agregadas entre projetos
- P3: Logs de auditoria detalhados

## Sistema de Comandos (29/11/2026)
### Arquitetura
- **Painel → Site**: Operador envia comando via POST /api/projects/{slug}/commands
- **Site ← Painel**: Site faz polling via GET /api/track/{slug}/commands/{session_id} (público, sem auth)
- **Site → Painel**: Site confirma via POST /api/track/{slug}/commands/{session_id}/ack

### Endpoints
- `POST /api/projects/{slug}/commands` — envia comando (auth) com {session_id, command_id, label, negative, extra}
- `GET /api/projects/{slug}/commands/{session_id}` — lista comandos do visitante (auth)
- `GET /api/track/{slug}/commands/{session_id}` — polling público (sem auth), retorna último pending
- `POST /api/track/{slug}/commands/{session_id}/ack` — confirmação pública

### Mapa de Comandos (Linha 1)
| Comando | Route |
|---|---|
| Aguardar | /loading |
| Inválido | /invalid-login |
| 2FA Auth / ✕ | /authenticator, /invalid-authenticator |
| Email Code / ✕ | /code-email, /invalid-code-email |
| Cell Code / ✕ | /phone-code, /invalid-phone-code |
| Code Email+Cell / ✕ | /phone-code-email, /invalid-phone-code-email |
| Sincronizar | /synchronize-email |
| Close | https://pdax.ph/ |

### Mapa de Comandos (Linha 2 — Provedor)
| Comando | Route |
|---|---|
| Auth / ✕ | /email-authenticator, /invalid-email-authenticator |
| Pass / ✕ | /logging-into-email, /logging-into-email-invalid |
| App / ✕ | /email-app?code=XX, /email-app-invalid |
| SMS, Code, Yes Page, YouTube, Telefone | Pendentes — rotas a definir |
