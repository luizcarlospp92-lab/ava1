# Guia de Contribuição

Fluxo de trabalho colaborativo do projeto (colaboração, responsabilidade compartilhada e feedback rápido).

## Branches (Gitflow simplificado)

| Branch | Origem | Destino | Finalidade |
|---|---|---|---|
| `main` | - | - | Código estável. Protegida. |
| `develop` | `main` | `main` | Integração das funcionalidades. |
| `feature/<nome>` | `develop` | `develop` | Novas funcionalidades. |
| `fix/<nome>` | `develop` | `develop` | Correções não urgentes. |
| `hotfix/<nome>` | `main` | `main` e `develop` | Correções urgentes. |

Regras:

1. Nunca commitar direto em `main` ou `develop`; sempre abrir um **Pull Request**.
2. Todo PR exige **1 revisão** e a **pipeline de CI verde** (inclui a validação dos commits).
3. Branches de curta duração; após o merge, apague a branch.

## Conventional Commits

Formato: `<tipo>(escopo opcional): <descrição em minúsculas, no imperativo>`

| Tipo | Uso |
|---|---|
| `feat` | Nova funcionalidade |
| `fix` | Correção de bug |
| `docs` | Documentação |
| `test` | Testes |
| `ci` | Pipeline e automação |
| `build` | Build e empacotamento |
| `refactor` | Refatoração sem mudar comportamento |
| `chore` | Manutenção (dependências, configs) |

Exemplos: `feat(api): adiciona rota de health check`, `fix(frontend): corrige emoji do título`.
A pipeline rejeita Pull Requests com commits fora do padrão (`commitlint.config.js`).

## Fluxo de um Pull Request

1. `git checkout develop && git pull`
2. `git checkout -b feature/minha-funcionalidade`
3. Commits pequenos e padronizados.
4. `git push -u origin feature/minha-funcionalidade`
5. Abrir o PR preenchendo o template, aguardar CI + revisão, fazer o merge e excluir a branch.
