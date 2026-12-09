# ava1 — Contador de Cafés ☕

Aplicação com **backend Node.js + Express** e **frontend em HTML/JS puro**: recebe o nome de uma pessoa,
devolve uma saudação com o tempo de preparo do café e mantém um **contador de cafés servidos**.
O projeto foi estruturado com práticas DevOps: fluxo de branches, Pull Requests, Conventional Commits,
pipeline de CI com testes automatizados, logs de erro, contêineres e infraestrutura como código.

## Sumário

- [Tecnologias e versões](#tecnologias-e-versões)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Como executar](#como-executar)
- [API](#api)
- [Logs e tratamento de erros](#logs-e-tratamento-de-erros)
- [Testes](#testes)
- [Pipeline de CI](#pipeline-de-ci)
- [Docker](#docker)
- [Infraestrutura como código](#infraestrutura-como-código)
- [Fluxo de trabalho Git](#fluxo-de-trabalho-git)

## Tecnologias e versões

| Tecnologia | Versão | Uso |
|---|---|---|
| Node.js | 22 (LTS) | Runtime (local e CI) |
| npm | 10.x | Gerenciador de pacotes |
| [Express](https://expressjs.com/) | 5.2.1 (`^5.2.1`) | Framework web / rotas HTTP |
| [Jest](https://jestjs.io/) | 30.5.2 (`^30.5.2`) | Testes unitários e de integração, cobertura |
| [Supertest](https://github.com/ladjs/supertest) | 7.3.1 (`^7.3.1`) | Chamadas HTTP nos testes de integração |
| [commitlint](https://commitlint.js.org/) + config-conventional | 19.x | Validação de Conventional Commits no CI |
| Docker Engine / Compose | 24+ / v2 | Contêineres (versões mínimas recomendadas) |
| Imagem base do backend | `node:22-alpine` | Multi-stage, usuário não-root |
| Imagem base do frontend | `nginx:1.27-alpine` | Servidor de arquivos estáticos |
| Terraform | >= 1.5 | Provider `kreuzwerker/docker` `~> 3.0` |
| Ansible | ansible-core 2.21 | Collection `community.docker` >= 3.0 (testado com 5.4.1) |
| Kubernetes | 1.28+ | Manifests `apps/v1` e `autoscaling/v2`; cluster local com kind ou minikube |
| GitHub Actions | `checkout@v4`, `setup-node@v4`, `upload-artifact@v4` | Pipeline de CI |

> A coluna "Versão" mostra o que está travado no `backend/package-lock.json`; o valor entre parênteses é o
> intervalo declarado no `package.json`. O pipeline usa `npm ci` para reproduzir exatamente o mesmo ambiente.

## Estrutura do projeto

```
.
├── .github/
│   ├── workflows/ci.yml              # Pipeline (build, testes, cobertura, commitlint)
│   └── PULL_REQUEST_TEMPLATE.md      # Checklist de Pull Request
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── server.js                     # Inicia o servidor (porta, logs de falhas fatais)
│   ├── src/
│   │   ├── app.js                    # Cria o app Express (rotas e middlewares)
│   │   ├── logger.js                 # Logs em JSON (console + arquivos)
│   │   ├── middlewares.js            # Log de requisições, 404 e tratador de erros
│   │   └── coffee/
│   │       ├── coffeeService.js      # Regra de negócio do contador
│   │       └── coffeeRouter.js       # Rotas /api/coffee
│   ├── tests/
│   │   ├── unit/                     # Testes unitários
│   │   └── integration/              # Testes de integração
│   ├── scripts/build.js              # Gera backend/dist
│   └── package.json
├── frontend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── index.html
│   └── imagens/fundo.png
├── ansible/                          # playbook, inventário e requirements
├── docker-compose.yml
├── k8s/                              # namespace, deployments, services e HPA
├── terraform/                        # versions, variables, main e outputs
├── commitlint.config.js
├── CONTRIBUTING.md                   # Branches, commits e fluxo de PR
└── README.md
```

## Como executar

Pré-requisitos: Node.js 22 e npm.

```bash
git clone https://github.com/luizcarlospp92-lab/ava1.git
cd ava1/backend
npm ci            # instala as dependências conforme o package-lock.json
npm start         # servidor em http://localhost:3000
```

Depois abra `frontend/index.html` no navegador. Para gerar o pacote do build: `npm run build` (saída em `backend/dist`).

## API

| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| `GET` | `/api/health` | — | `200` `{ "status": "ok", "uptime": 12.3 }` |
| `POST` | `/api/saudacao` | `{ "nome": "João" }` | `200` `{ "mensagem": "...", "tempo": "2 minuto(s)" }` |
| `POST` | `/api/saudacao` | nome ausente ou vazio | `400` `{ "erro": "O nome é obrigatório." }` |
| `GET` | `/api/coffee` | — | `200` `{ "count": 0 }` |
| `POST` | `/api/coffee` | opcional `{ "cups": 2 }` (padrão 1) | `201` `{ "count": 2 }` |
| `POST` | `/api/coffee` | `cups` inválido (≤ 0, decimal, texto) | `400` `{ "error": "..." }` |
| `DELETE` | `/api/coffee` | — | `200` `{ "count": 0 }` |

```bash
curl -X POST http://localhost:3000/api/coffee -H "Content-Type: application/json" -d '{"cups": 2}'
curl http://localhost:3000/api/coffee
```

**Observação:** o contador é mantido em memória e zera quando o servidor reinicia.

## Logs e tratamento de erros

O backend registra eventos em **JSON, uma linha por evento**, sem dependências externas (`backend/src/logger.js`).

```json
{"timestamp":"2026-12-09T21:05:04.209Z","level":"error","message":"erro interno do servidor","method":"POST","url":"/api/saudacao","erro":"falha simulada","stack":"Error: ..."}
```

| Nível | Quando é usado |
|---|---|
| `info` | Servidor iniciado e cada requisição concluída (método, rota, status, duração) |
| `warn` | Erros do cliente: nome inválido, JSON malformado, rota inexistente (404) |
| `error` | Erros inesperados (500) e falhas fatais, sempre com *stack trace* |

| Variável | Efeito |
|---|---|
| `LOG_DIR` | Se definida, grava `app.log` (todos os níveis) e `error.log` (só erros) nessa pasta. Sem ela, só console. |
| `NODE_ENV=test` | Silencia o console durante os testes. |
| `PORT` | Porta do servidor (padrão `3000`). |

```bash
cd backend
LOG_DIR=./logs npm start
tail -f logs/error.log
```

O tratamento é centralizado em `backend/src/middlewares.js`: rotas inexistentes devolvem `404`, JSON inválido
devolve `400` e qualquer erro inesperado devolve `500` com mensagem genérica (o *stack trace* fica apenas no log,
nunca na resposta). Erros fatais (`uncaughtException` e `unhandledRejection`) são registrados e o processo encerra
com código 1, para que Docker/Kubernetes o reiniciem.

## Testes

| Tipo | Pasta | O que cobre |
|---|---|---|
| Unitários | `tests/unit` | `coffeeService` (contador) e `logger` |
| Integração | `tests/integration` | Rotas `/api/coffee`, `/api/saudacao`, `/api/health`, 404, JSON inválido e erro 500 |

```bash
cd backend
npm run test:unit          # testes unitários
npm run test:integration   # testes de integração
npm test                   # todos, com relatório de cobertura em backend/coverage
```

## Pipeline de CI

Arquivo: `.github/workflows/ci.yml`, executado em push e Pull Request para `main` e `develop`.

| Stage | Job | Steps principais | Artefato |
|---|---|---|---|
| 1. Build | `build` | checkout, setup Node 22, `npm ci`, `npm run build` | `ava1-pacote` |
| 2. Testes | `unit-tests` | `npm run test:unit` | — |
| 2. Testes | `integration-tests` | `npm run test:integration` | — |
| 3. Docker | `docker-build` | `docker build` (backend e frontend), sobe o contêiner e consulta `/api/health` | — |
| 3. Relatório | `coverage` | `npm test` | `relatorio-cobertura` |
| Qualidade | `commit-lint` (só em PR) | valida Conventional Commits | — |

Os jobs de teste só iniciam após o build (`needs: build`) e rodam em paralelo; a cobertura só roda se ambos passarem.

## Docker

### Máquina virtual × contêiner

| | Máquina virtual | Contêiner |
|---|---|---|
| Isolamento | Sistema operacional completo por VM (hypervisor) | Processos isolados que **compartilham o kernel** do host |
| Tamanho | GBs | MBs (a imagem do backend usa Alpine) |
| Inicialização | Minutos | Segundos |
| Uso aqui | - | A mesma imagem roda no notebook, na CI e em produção |

### Arquivos

| Arquivo | Função |
|---|---|
| `backend/Dockerfile` | Imagem da API em **2 estágios**: o 1º instala só dependências de produção (`npm ci --omit=dev`, sem jest/supertest); o 2º copia `server.js` e `src/`. Roda com o usuário `node` (não-root) e tem `HEALTHCHECK` em `/api/health`. |
| `frontend/Dockerfile` | Serve o HTML estático com nginx. |
| `*/.dockerignore` | Evita enviar `node_modules`, testes e logs ao contexto de build. |
| `docker-compose.yml` | Sobe backend + frontend juntos, com volume para os logs e `depends_on` esperando o backend ficar saudável. |

### Executar com Docker Compose

```bash
docker compose up --build -d     # constrói e sobe tudo
docker compose ps                # backend deve aparecer como "healthy"
```

- Frontend: http://localhost:8080
- API: http://localhost:3000/api/health

```bash
docker compose logs -f backend                            # logs em tempo real (stdout)
docker compose exec backend tail -f /app/logs/error.log   # arquivo de erros
docker compose down                                       # derruba (o volume de logs permanece)
docker compose down -v                                    # derruba e apaga o volume
```

### Executar só o backend, sem Compose

```bash
docker build -t ava1-backend:1.0.0 ./backend
docker run -d --name ava1-api -p 3000:3000 ava1-backend:1.0.0
curl http://localhost:3000/api/health
docker logs ava1-api
```

## Infraestrutura como código

**IaC** significa descrever a infraestrutura em arquivos versionados no Git, em vez de configurá-la
manualmente. O mesmo fluxo de branches, PRs e CI vale para a infraestrutura.

| Ferramenta | Papel neste projeto | Pasta |
|---|---|---|
| **Terraform** | *Provisiona* recursos de forma declarativa: rede, volume, imagens e contêineres (`plan` mostra o que vai mudar antes de aplicar) | `terraform/` |
| **Ansible** | *Configura* o servidor: instala o Docker e implanta a aplicação, de forma idempotente | `ansible/` |
| **Kubernetes** | *Orquestra* os contêineres: réplicas, atualização sem downtime, self-healing e auto-scaling | `k8s/` |

> Terraform e Ansible são **alternativas** para subir a mesma aplicação (cada um mostra um estilo de IaC);
> não rode os dois ao mesmo tempo, pois disputam as mesmas portas e nomes de contêiner. O Kubernetes é a etapa
> seguinte, para rodar em cluster.

### Terraform

```bash
cd terraform
terraform init       # baixa o provider docker
terraform fmt -check # confere a formatação
terraform validate
terraform plan       # mostra o que será criado
terraform apply      # cria rede, volume, imagens e contêineres
terraform output     # URLs da API e do frontend
terraform destroy    # remove tudo
```

Variáveis (`terraform/variables.tf`): `app_version`, `backend_port`, `frontend_port`.
Exemplo: `terraform apply -var="backend_port=3001"`.

> Após o primeiro `terraform init`, faça commit do arquivo `.terraform.lock.hcl` (fixa a versão exata do provider).

### Ansible

```bash
cd ansible
ansible-galaxy collection install -r requirements.yml
ansible-playbook playbook.yml --syntax-check
ansible-playbook playbook.yml --ask-become-pass
```

O playbook (alvo: Ubuntu/Debian) instala o Docker, garante o serviço ativo, constrói as imagens, sobe os
contêineres e aguarda o `/api/health` responder. Rodar duas vezes não causa efeitos indesejados (idempotência).
Para um servidor remoto, edite `ansible/inventory.ini`.

### Kubernetes

| Recurso | Arquivo | O que demonstra |
|---|---|---|
| Namespace `ava1` | `k8s/namespace.yaml` | Isolamento lógico |
| Deployment `backend` (3 réplicas) + Service | `k8s/backend.yaml` | Orquestração, *rolling update*, probes |
| Deployment `frontend` (2 réplicas) + Service | `k8s/frontend.yaml` | Múltiplos serviços |
| HorizontalPodAutoscaler | `k8s/hpa.yaml` | **Auto-scaling**: de 3 a 6 réplicas com CPU média acima de 70% |

**Self-healing:** a `livenessProbe` reinicia contêineres que travam, a `readinessProbe` tira do balanceamento Pods
que ainda não estão prontos, e o Deployment recria qualquer Pod que desapareça.

```bash
# 1. Cluster local (exemplo com kind) e imagens
docker compose build
kind create cluster --name ava1
kind load docker-image ava1-backend:1.0.0 ava1-frontend:1.0.0 --name ava1

# 2. Aplicar os manifests (o namespace primeiro)
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/
kubectl -n ava1 get pods,svc,hpa

# 3. Acessar (em dois terminais)
kubectl -n ava1 port-forward svc/backend 3000:3000
kubectl -n ava1 port-forward svc/frontend 8080:8080
```

Demonstração de **self-healing**:

```bash
kubectl -n ava1 get pods -l app=backend
kubectl -n ava1 delete pod <nome-de-um-pod>      # simula uma falha
kubectl -n ava1 get pods -l app=backend -w       # um novo Pod é criado sozinho
```

Demonstração de **auto-scaling** (precisa do metrics-server: `minikube addons enable metrics-server` no minikube;
no kind, instale-o separadamente):

```bash
kubectl -n ava1 get hpa backend -w
# em outro terminal, gere carga:
kubectl -n ava1 run carga --rm -it --image=busybox:1.36 --restart=Never -- \
  /bin/sh -c "while true; do wget -q -O- http://backend:3000/api/health; done"
```

No Kubernetes os logs saem no *stdout* (`kubectl -n ava1 logs deploy/backend`), prática recomendada para
contêineres, já que `LOG_DIR` não é definido nesse ambiente.

## Fluxo de trabalho Git

- Branches: `main` (estável), `develop` (integração), `feature/*`, `fix/*` e `hotfix/*`.
- Nenhum push direto em `main` ou `develop`; toda mudança entra por Pull Request com CI verde e ao menos uma aprovação.
- Commits seguem o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/): `feat(coffee): adiciona contador de cafés`.

Detalhes completos em [CONTRIBUTING.md](CONTRIBUTING.md).
