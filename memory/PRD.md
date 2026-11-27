# Donas API Panel connected — PRD

## Original problem
Painel administrativo "Donas API Panel connected" (pt-BR), inspirado no Donatello: área de Dashboard, ala de Domínios, ala de Configurações, dois cards PDAX e BLING. Visual sofisticado, usando as imagens enviadas.

## User choices
- PDAX/BLING cards: só visual (MOCKED)
- Login email/usuário + senha: master donas@gmail.com; operadores web, marcola
- Domínios: cadastrar, editar, remover
- Usar as imagens do Donatello

## Architecture
FastAPI + MongoDB (users, domains, settings), JWT bearer (bcrypt), seed via .env. React + Tailwind + shadcn, dark purple/green theme (Syne / Plus Jakarta / JetBrains Mono).

## Implemented (2026-11-27)
- Login (email or username), 7-day session, logout (desktop + mobile)
- Dashboard: hero, KPIs, PDAX & BLING cards (simulated), activity feed (mock)
- Domains CRUD with search, validation, duplicate check, delete confirm
- Settings: panel/webhooks (master only), change password, users list

## Backlog
- P1: real PDAX and Bling API connections (keys in Settings)
- P1: per-role permissions for domains; login rate limiting
- P2: real activity log, DNS/SSL verification, user management UI
