# Carteira Financeira

Sistema full-stack de carteira digital com depósitos, transferências e reversão de transações.

## Pré-requisitos

- Node.js >= 18
- npm ou yarn

## Estrutura

- `backend/` — NestJS API
- `frontend/` — Next.js + Materialize CSS

## Como rodar

### 1. Configurar Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run start:dev
```

A API roda em `http://localhost:3001`.

### 2. Configurar Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

O front roda em `http://localhost:3000`.

## Testes

### Backend (NestJS + Jest)

```bash
cd backend
npm test
```

### Frontend (Next.js + Jest + React Testing Library)

```bash
cd frontend
npm test
```

## Banco de dados

O projeto usa SQLite via Prisma para persistência local, ideal para demonstrações e testes. O arquivo do banco é criado automaticamente em `backend/prisma/dev.db`.

## Email (dev)

Se `SMTP_USER` não for configurado, o backend apenas imprime o email no console.
