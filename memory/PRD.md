# Donas API Panel connected — PRD

## Original problem
Painel administrativo "Donas API Panel connected" (pt-BR), inspirado no Donatello: área de Dashboard, ala de Domínios, ala de Configurações, dois cards de projeto. Visual sofisticado, usando as imagens enviadas.

## User choices
- Cards Projeto 1/Projeto 2: só visual (MOCKED)
- Login email/usuário + senha: master donas@gmail.com; operadores web, marcola
- Domínios: cadastrar, editar, remover
- Usar as imagens do Donatello

## Architecture
FastAPI + MongoDB (users, domains, settings), JWT bearer (bcrypt), seed via .env. React + Tailwind + shadcn, dark purple/green theme (Syne / Plus Jakarta / JetBrains Mono).

## Implemented (2026-11-27)
- Login (email or username), 7-day session, logout (desktop + mobile)
- Dashboard: hero, KPIs, Projeto 1 & Projeto 2 cards (simulated), activity feed (mock)
- Domains CRUD with search, validation, duplicate check, delete confirm
- Settings: panel/webhooks (master only), change password, users list

## Iteration 2 (2026-11-28) — Hub de projetos
- Panel is now generic: `projects` collection (name, slug, tagline, description, color, image, status, member_ids, credentials[])
- Projeto 1 & Projeto 2 seeded as projects; legacy domain `integration` migrated to `project_ids`
- Project page template (/projetos/:slug): hero, KPIs, tabs Visão geral (EXAMPLE metrics) / Domínios / Credenciais (masked, reveal logged, master edits) / Histórico
- Master creates/edits/removes projects and picks operators with access; operators only see their projects
- Real activity log (`activity` collection) on dashboard and per project
- Sidebar "Meus projetos", /projetos hub with search, domains page with project filter
- Webhooks moved from Settings into each project's Credenciais

## Backlog
- P1: real API connections for Projeto 1 and Projeto 2 (keys already stored per project in Credenciais)
- P1: per-role permissions for domains; login rate limiting
- P2: real activity log, DNS/SSL verification, user management UI

## Iteration 4 (2026-11-28) — Modelo de cabeçalho do projeto
- ProjectHeader.jsx reutilizável (igual à imagem enviada): barra com logo, relógio ao vivo, data, tema, Som ON/OFF, Administração, Domínios, BLOCK/IPS, Sair; 4 cards (VISITANTES online/ausente/offline, CLICKS, DADOS+WALLETS, ÚLTIMOS ACESSOS com bandeira/dispositivo/navegador)
- VISITANTES/CLICKS/DADOS/ACESSOS = dados de EXEMPLO (helper headerMetrics em lib/projects.js) até ligar rastreamento real
- WALLETS = carteiras reais por projeto (model Wallet; endpoints GET/POST/PUT/DELETE /api/projects/{slug}/wallets, master-only para escrita); nova aba Carteiras + WalletDialog
- Hero antigo + KPIs substituídos pelo novo cabeçalho; mesmo modelo serve para qualquer projeto
- BLOCK/IPS ainda é placeholder (toast "em breve")
- Renamed projects: PDAX -> Projeto 1 (slug projeto-1), BLING -> Projeto 2 (slug projeto-2); migration on startup updates existing DB (names, slugs, descriptions, sample credential URLs, sample domains, activity)

## Iteration 5 (2026-11-28) — Cabeçalho do projeto funcional (rastreamento real)
- Abas da página do projeto removidas; Carteiras e Domínios abrem em modal pelo cabeçalho
- backend/tracking.py: API pública /api/track/{slug}/session|click|data|status|script.js (sem login), coleções visitor_sessions, track_events, blocked_ips
- Online/Ausente/Offline reais: Ausente após 5s sem atividade (script), Offline sem sinal por 15s ou "leave"
- Modais: Visitantes (filtros + bloquear IP), Clicks (Ver detalhes), Dados recebidos, BLOCK/IPS (IP ou faixa CIDR, motivo, desbloquear)
- IP bloqueado: recusado (403 kick), sessões marcadas e script troca a página por "Acesso bloqueado"
- Lixeiras de Clicks/Dados (só master), tema claro/escuro (theme-light.css, salvo no aparelho), Som ON/OFF com bipes em novo visitante/clique/dado
- Começa vazio; geolocalização só se enviada no payload ou header cf-ipcountry
