# Ferraco CRM: plano de produto
> Gerado em 13/12/2026 a partir da auditoria FUSE e de pesquisa de mercado. Commit: aeb3c6d (09/12/2026; o commit local do piloto 0fe598a, "tipos e testes antes do deploy", ainda espera push). Para implementar com o Claude Code: comece pela seção 9.

---

## 1. Resumo em uma página

**O que é.** Site institucional e CRM da Metalúrgica Ferraco (fabricante de equipamentos para pecuária leiteira: canzil, bezerreiro, free stall, sistema de contenção e bebedouros, segundo `apps/frontend/src/components/ProductsSection.tsx`). O site tem chat de captação de leads; o painel tem leads em kanban, funil de vendas, atendimento de WhatsApp ligado ao celular da empresa, chatbot por fluxo de perguntas, automações de mensagens, recorrência, modelos de mensagem, relatórios, editor da página inicial, chaves de API e webhooks.

**Para quem.** Hoje: a equipe comercial de um único cliente. Como produto: pequenas e médias indústrias que vendem por representante e por WhatsApp e recebem pedidos de orçamento pelo site.

**Por que alguém pagaria.** Para não perder pedido de orçamento que chega pelo site e pelo WhatsApp, e saber em que pé está cada negociação. CRMs nacionais cobram de R$ 59 a R$ 118 por usuário por mês (Agendor, RD Station CRM).

**Estado atual em uma frase.** Publicado e em uso em `metalurgicaferraco.com.br`, com muita funcionalidade (63 modelos Prisma), mas **feito para um cliente só** (nenhum campo de empresa ou tenant), com WhatsApp por biblioteca **não oficial** (`whatsapp-web.js`), "IA" que é **simulada** (heurística) e integrações de e-mail, SMS e HubSpot em parte simuladas.

**Nota da matriz FUSE:** 60 (operacional, classe B).

**Recomendação:** (a) **para o cliente Ferraco**, estabilizar e reduzir risco (push do piloto, tipos do frontend, rollback, chave SSH conferida, repositório privado, aviso honesto sobre a "IA", plano de saída do WhatsApp não oficial); (b) **como produto**, **não lançar um CRM genérico separado**: portar o núcleo comercial (captação pelo site, chat de qualificação, kanban de leads, WhatsApp) para dentro do **MetalGest como módulo "MetalGest Vendas"**, onde o lead vira orçamento por peso e ordem de produção. O mercado de CRM genérico é disputado por Agendor, RD Station, Ploomes e Kommo; o que nenhum deles faz é ligar o lead ao orçamento da fábrica.

**Os 3 próximos passos:**
1. Subir o commit do piloto 0fe598a e tornar o repositório privado (ou revisar o que está exposto).
2. Trocar a palavra "IA" das telas por "análise automática" até existir modelo de linguagem de verdade, e documentar para o cliente o risco do WhatsApp não oficial.
3. Decidir com o Charles a fusão no MetalGest; se sim, começar pela Tarefa 7 da seção 9 (extrair o módulo de leads e chat de captação como pacote reaproveitável).

---

## 2. Nome, marca e domínio

### 2.1 Para o cliente

| Item | Situação |
|---|---|
| Domínio | `metalurgicaferraco.com.br`, `www`, `base` e curinga `*` (VPS-A), respondeu em 11/12/2026 |
| DNS | na Umbler, por causa do e-mail; o curinga `*` não tem uso no código (mapa DNS) |
| Nome interno | "Ferraco CRM" (nome do cliente; não serve como marca de produto) |

O domínio é do cliente e fica como está.

### 2.2 Se virar produto genérico

**Recomendado: não criar marca nova.** O módulo entra no MetalGest como **MetalGest Vendas**, usando `metalgest.com.br` (já seu). Motivo: uma marca a menos para manter, e o diferencial (lead que vira orçamento e produção) só existe junto do MetalGest.

Se o Charles preferir um produto separado, nomes conferidos no Hostinger em 13/12/2026:

| Nome | .com.br | .com | Comentário |
|---|---|---|---|
| FabriLead | livre | livre | diz "fábrica" e "lead"; o melhor para CRM de indústria |
| OrçaFabril | livre | livre | foca no pedido de orçamento; acento complica o domínio (`orcafabril`) |
| MetalVendas | livre | livre | casa com MetalGest, mas restringe a metal |
| CampoLead | livre | livre | se o foco for indústria de equipamentos para o agro, como o próprio cliente |
| ForjaCRM | livre | ocupado | evitar (o `.com` é de terceiro) |

---

## 3. O que o produto faz hoje

Monorepo npm workspaces: `apps/frontend` (React 18, TypeScript, Vite, Tailwind, shadcn/ui, React Query, Zustand, Socket.IO), `apps/backend` (Express, TypeScript, Prisma com 63 modelos, Socket.IO, Jest), `packages/shared`. Há `CLAUDE.md` na raiz. Deploy por `.github/workflows/deploy-vps.yml` (998 linhas).

| Módulo | O que faz | Evidência |
|---|---|---|
| Site institucional | Página inicial com produtos, sobre, experiência, contato, botão de WhatsApp | `apps/frontend/src/pages/Index.tsx`; `components/ProductsSection.tsx`, `HeroSection.tsx`, `WhatsAppFloatingButton.tsx` |
| Editor do site | Editar textos e imagens da página inicial pelo painel, com histórico | `pages/admin/AdminLandingPageEditor.tsx`, `AdminLandingPageSettings.tsx`; modelos `LandingPageConfig`, `LandingPageConfigHistory`; módulo `landing-page-settings` |
| Chat de captação | Chat público em perguntas e respostas (fluxo por regras, versão 3) que qualifica o visitante e grava o lead, com etapa de consentimento de marketing | `pages/PublicChat.tsx`, `components/ChatWidget.tsx`; `apps/backend/src/modules/chatbot/conversationFlowV3.ts` (etapa `marketing_consent`, linha 328) |
| Leads parciais | Grava lead incompleto quando o visitante abandona | módulo `partial-leads`; modelo `PartialLead` |
| Leads e kanban | Lista e quadro de leads, colunas configuráveis, tags, notas, duplicados | `pages/admin/AdminLeads.tsx`; modelos `Lead`, `KanbanColumn`, `Tag`, `Note`, `DuplicateDetection` |
| Funil e oportunidades | Pipelines, etapas e oportunidades | módulo `pipeline`; modelos `Pipeline`, `PipelineStage`, `Opportunity` |
| WhatsApp | Conecta o WhatsApp da empresa por QR Code, lê e envia mensagens em tempo real; conversas buscadas direto do WhatsApp (o banco guarda só metadados) | `CLAUDE.md` seção "WhatsApp Integration"; `services/whatsappWebJS.service.ts`; `pages/admin/AdminWhatsApp.tsx`, `AdminChat.tsx`; dependência `whatsapp-web.js ^1.34.8` em `apps/backend/package.json:47` |
| Robô de WhatsApp | Sessões de bot por fluxo no WhatsApp | módulo `whatsapp-bot`; modelos `WhatsAppBotSession`, `WhatsAppBotMessage`; `pages/admin/AdminChatbotConfig.tsx` |
| Automações | Mensagens automáticas por coluna do kanban, com configuração de horário | módulos `automations`, `whatsapp-automation`; `pages/admin/WhatsAppAutomations.tsx`; modelos `AutomationKanbanColumn`, `WhatsAppAutomation` |
| Recorrência | Recontato de leads com modelos de mensagem e painel | módulo `recurrence`; `pages/RecurrenceDashboard.tsx`, `RecurrenceTemplates.tsx`; `services/leadRecurrence.service.ts` |
| Biblioteca de modelos | Modelos de mensagem reutilizáveis | módulo `template-library`; `pages/TemplateLibrary.tsx` |
| Relatórios e painel | Painel com indicadores e relatórios | `pages/admin/AdminDashboard.tsx`, `AdminReports.tsx`; módulos `dashboard`, `reports` |
| "IA" | Análise de sentimento, recomendação, previsão de conversão e pontuação de lead **por heurística**, sem modelo de linguagem | `apps/backend/src/modules/ai/ai.service.ts:55-56` ("Análise de sentimento simulada / Em produção, você usaria uma API de NLP real"); modelos `AIAnalysis`, `ConversionPrediction`, `LeadScoring` |
| Comunicações | E-mail por SendGrid e SMS por Twilio, que **simulam sucesso** quando as chaves não existem; envio de WhatsApp por essa rota é "implementação simulada" | `apps/backend/src/modules/communications/communications.service.ts:303-305, 347-349, 387-388` |
| Integrações | HubSpot e outras; sincronização "simulada" | `apps/backend/src/modules/integrations/integrations.service.ts:338, 344` |
| API pública | Chaves de API, registro de uso, webhooks com entregas | módulos `api-keys`, `external`, `webhooks`; `pages/admin/ApiKeys.tsx` |
| Usuários e permissões | Usuários, equipes, permissões por papel, auditoria | modelos `User`, `UserPermission`, `Team`, `AuditLog`; `components/PermissionGate.tsx`, `ProtectedRoute.tsx` |
| Segurança básica | JWT de 15 minutos e refresh de 7 dias, limite de requisições (100/min geral, 10/min autenticação) | `CLAUDE.md` seções "JWT Authentication" e "Rate Limiting" |

**Testes:** 7 arquivos; 11 testes unitários do backend passam e o de integração de recorrência precisa de banco (registro do piloto).

---

## 4. O que falta ou está quebrado

| # | Problema | Evidência | Gravidade |
|---|---|---|---|
| 1 | WhatsApp por biblioteca não oficial que automatiza o WhatsApp Web; viola os termos do WhatsApp e pode levar ao banimento do número da empresa | `apps/backend/package.json:47`; riscos descritos em [SocialHub](https://www.socialhub.pro/blog/baileys-wwebjs-venom-riscos-apis-whatsapp-nao-oficiais/) | alta |
| 2 | Telas chamam de "IA" uma análise por regras fixas | `modules/ai/ai.service.ts:55-56` | alta (promessa) |
| 3 | E-mail, SMS e integrações "simulam sucesso" sem chave: o usuário pode achar que enviou e nada saiu | `communications.service.ts:303-305, 347-349, 387-388`; `integrations.service.ts:338, 344` | alta |
| 4 | Repositório **público** com código de um cliente | inventário FUSE ("Repo PÚBLICO") | alta |
| 5 | Commit do piloto (validação de tipos e testes antes do deploy) sem push | registro do piloto | alta |
| 6 | Frontend tem 50 erros de TypeScript; o build do Vite não confere tipos | registro do piloto | média |
| 7 | Deploy sem rollback: grava o SHA novo antes de subir e faz `compose down` antes do `up` | registro do piloto; `.github/workflows/deploy-vps.yml` | média |
| 8 | SSH do deploy sem conferência da chave do servidor | `.github/workflows/deploy-vps.yml:179, 190, 578` (`StrictHostKeyChecking=no`) | média |
| 9 | Código morto `partialLeadService.ts` chamando rotas inexistentes | `apps/frontend/src/services/partialLeadService.ts` (registro do piloto) | baixa |
| 10 | Nenhum campo de empresa ou tenant: não atende um segundo cliente | `apps/backend/prisma/schema.prisma` (63 modelos, nenhum `companyId`) | crítica (para produto) |
| 11 | Mensagens de WhatsApp não ficam no banco (arquitetura "stateless"): se o número for banido ou trocado, o histórico some do CRM | `CLAUDE.md` ("No message persistence in PostgreSQL") | média |
| 12 | Uma sessão de WhatsApp por instância | `CLAUDE.md` ("Single session per instance") | média (para produto) |
| 13 | Três versões do fluxo do chatbot no código (`conversationFlow.ts`, `V2`, `V3`) | `apps/backend/src/modules/chatbot/` | baixa |
| 14 | `CLAUDE.md` diz "45 tables" e o schema tem 63 modelos | `CLAUDE.md` seção "Database Schema" | baixa |
| 15 | Curinga DNS `*` sem uso | mapa DNS | baixa |
| 16 | Modelos sem uso aparente (`DigitalSignature`, `ConversionPrediction`) inflam o schema (**inferido**, conferir referências) | `schema.prisma` | baixa |
| 17 | Sem testes E2E; poucos testes de rota | inventário (7 arquivos de teste) | média |

---

## 5. Pesquisa de mercado

### 5.1 Público e problema

- **Público como produto:** indústrias pequenas e médias que vendem sob pedido, com representantes, e recebem contatos pelo site, telefone e WhatsApp. O Agendor descreve as dores típicas: orçamentos parados sem retorno, representantes que não registram as visitas e "combinados" que ficam perdidos no WhatsApp ([Agendor, CRM para indústrias](https://www.agendor.com.br/clientes/crm-para-industrias)).
- **O problema do cliente Ferraco** (**inferido** pelo que foi construído): responder rápido quem pede orçamento no site, qualificar (rebanho, produto, região), passar ao vendedor e não deixar esfriar.
- **Quem decide:** o dono ou o gerente comercial; quem usa: vendedores, atendentes e representantes.

### 5.2 Concorrentes

Preços vistos em 12 e 13/12/2026.

| Nome | País | O que faz | Preço público | Ponto forte | Ponto fraco | Fonte |
|---|---|---|---|---|---|---|
| Agendor | Brasil | CRM de vendas B2B, app de campo, agente de IA no plano maior | Gratuito até 3 usuários; Pro R$ 59; Performance R$ 83; Intelligence R$ 299 (a partir de 4 vendedores); WhatsApp Sync R$ 49 por número | Feito para indústria e representantes | Sem captação no site nem orçamento técnico | [Agendor](https://www.agendor.com.br/planos-precos/crm) |
| RD Station CRM | Brasil | CRM de vendas com extensão de WhatsApp | Free até 4 usuários; Basic R$ 65,70 e Pro R$ 117,90 por usuário (anual); Advanced sob consulta | Marca forte, integra com o RD Marketing | Por usuário encarece; WhatsApp por extensão | [RD Station](https://www.rdstation.com/precos-crm/) |
| Ploomes | Brasil | CRM com propostas e orçamentos para B2B | Não publicado; teste de 14 dias | Gera propostas com produtos | Preço só com vendedor | [JivoChat](https://www.jivochat.com.br/blog/reviews/crm/ploomes-crm-e-bom.html) |
| Kommo | EUA (forte no Brasil) | CRM centrado em mensageiros, Salesbot, API oficial do WhatsApp | US$ 20, 30 e 45 por usuário por mês, contrato mínimo de 6 meses | WhatsApp e robôs | Em dólar, sem plano mensal | [Kommo](https://www.kommo.com/br/precos/compare-planos/) |
| Ferraco CRM (hoje) | Brasil | Site, chat de captação, kanban, WhatsApp | uso interno | Já ligado ao site do cliente | Um cliente só; WhatsApp não oficial | este repositório |

**Custo do WhatsApp oficial** (para qualquer produto que use a API da Meta): marketing de R$ 0,39 a R$ 0,45 por mensagem; utilidade e serviço de R$ 0,04 a R$ 0,05; a partir de 01/10/2026, mensagens de serviço e utilidade dentro da janela de 24 horas passam a ser cobradas ([RD Station](https://www.rdstation.com/nova-precificacao-meta-2026/)).

### 5.3 Tamanho e tendências (só com fonte)

- Os CRMs nacionais vendem WhatsApp como recurso central ou extra pago (Agendor com WhatsApp Sync a R$ 49 por número; RD com extensão em todos os planos; Kommo com números por plano), conforme as páginas de preço acima.
- Bibliotecas não oficiais (Baileys, whatsapp-web.js, Venom) trazem risco de banimento, violação dos termos e instabilidade ([SocialHub](https://www.socialhub.pro/blog/baileys-wwebjs-venom-riscos-apis-whatsapp-nao-oficiais/), 15/04/2026).
- Não achei número confiável de indústrias brasileiras que usam CRM.

### 5.4 O que faz o cliente pagar e o que reclama

- Paga por: resposta rápida ao lead, histórico do WhatsApp junto do cliente, funil visível para o gerente ([Agendor](https://www.agendor.com.br/clientes/crm-para-industrias)).
- Reclama de: preço por usuário que cresce com a equipe (RD Pro exige 4 usuários; Agendor Intelligence a partir de 4 vendedores), preço só com vendedor (Ploomes), cobrança em dólar e contrato mínimo (Kommo), conforme as páginas citadas.

### 5.5 Diferencial possível

Ninguém da tabela liga o **lead** ao **orçamento técnico** e à **produção**. Dentro do MetalGest, o lead do site vira orçamento por peso e metro, a aprovação vira ordem de produção e o vendedor vê tudo na mesma tela. Esse é o motivo para fundir, e não para competir sozinho com Agendor e RD.

---

## 6. Proposta de produto

### 6.1 Para o cliente Ferraco
Manter o que funciona, reduzir os riscos (WhatsApp, repositório público, deploy sem volta), ser honesto sobre a "IA" e medir o resultado comercial (leads por mês, tempo de primeira resposta, conversão).

### 6.2 Como produto: MetalGest Vendas
- **Posicionamento:** "Do pedido de orçamento à fábrica: os leads do site e do WhatsApp entram num funil e viram orçamento no MetalGest."
- **Cliente ideal:** metalúrgica ou fabricante de equipamentos com 3 a 30 pessoas, com site e WhatsApp comercial.
- **O que entra no módulo:** chat de captação para o site (o fluxo V3 virando configurável), formulário de orçamento, kanban de leads, tags e notas, recontato automático, WhatsApp **pela API oficial** com histórico guardado, conversão do lead em cliente e orçamento.
- **O que fica de fora:** "IA" simulada, integrações simuladas, assinatura digital, editor completo de site (vira um mini-site de catálogo simples, opcional).
- **Preço:** plano "Fábrica + Vendas" a R$ 249/mês (ver plano do MetalGest), com mensagens do WhatsApp oficial repassadas a preço de custo ou franquia mensal (decisão do Charles).
- **Canais:** os mesmos do MetalGest; a Metalúrgica Ferraco como caso de uso, com autorização.

---

## 7. Inventário completo de melhorias

Área "cliente" = melhorias para a Metalúrgica Ferraco; "produto" = para virar módulo genérico.

| ID | Área | Melhoria | Por que importa | Prior. | Esforço | Critério de pronto |
|---|---|---|---|---|---|---|
| FC-001 | infraestrutura | Push do commit do piloto 0fe598a (validação antes do deploy) | deploy sem teste | P0 | P | job `validate` verde na main |
| FC-002 | segurança | Tornar o repositório privado ou revisar o histórico em busca de dados do cliente | código de cliente exposto | P0 | P | repositório privado ou revisão registrada |
| FC-003 | segurança | Conferir a chave do servidor no SSH do deploy (known_hosts por secret) | ataque de intermediário | P0 | P | `StrictHostKeyChecking=yes` com host conhecido |
| FC-004 | produto | Trocar "IA" por "análise automática" nas telas, ou ligar um modelo de linguagem de verdade | promessa falsa | P0 | P | nenhuma tela diz IA sem modelo real |
| FC-005 | qualidade | Comunicações e integrações sem chave devem falhar com aviso, não simular sucesso em produção | usuário acha que enviou | P0 | P | sem chave em produção, envio retorna erro visível |
| FC-006 | infraestrutura | Backup diário do PostgreSQL e da pasta de sessões do WhatsApp, com teste de restauração | perda de dados | P0 | M | restauração testada |
| FC-007 | suporte | Documento para o cliente sobre o risco do WhatsApp não oficial e plano de contingência | decisão informada | P0 | P | documento entregue ao Charles |
| FC-008 | qualidade | Corrigir os 50 erros de TypeScript do frontend e colocar o type-check no job `validate` | erros escondidos | P1 | M | `tsc --noEmit -p tsconfig.app.json` sem erro no CI |
| FC-009 | infraestrutura | Rollback automático: guardar o SHA anterior, subir antes de derrubar, voltar se o health falhar | indisponibilidade | P1 | M | teste com versão quebrada volta sozinha |
| FC-010 | qualidade | Apagar `partialLeadService.ts` (morto) | confusão | P1 | P | arquivo removido, build verde |
| FC-011 | qualidade | Ficar só com a versão atual do fluxo do chatbot (V3) | manutenção | P2 | P | V1 e V2 removidos sem referência |
| FC-012 | qualidade | Atualizar o `CLAUDE.md` (63 modelos, regras novas) | agente com mapa errado | P1 | P | números conferidos |
| FC-013 | produto | Guardar as mensagens de WhatsApp no banco (histórico do lead) | histórico some se o número cair | P1 | M | conversa visível com WhatsApp desconectado |
| FC-014 | produto | Migrar para a API oficial do WhatsApp (Cloud API) por provedor ou direto na Meta | risco de banimento | P1 | G | mensagens enviadas e recebidas pela API oficial |
| FC-015 | produto | Modelos de mensagem aprovados na Meta para recontato fora da janela de 24 h | exigência da API oficial | P1 | M | 3 modelos aprovados e em uso |
| FC-016 | LGPD | Consentimento do chat gravado com data, texto e origem; descadastro por palavra-chave | base legal | P1 | P | consentimento consultável por lead |
| FC-017 | LGPD | Política de privacidade e aviso no chat do site | transparência | P1 | P | link visível no chat |
| FC-018 | LGPD | Exportar e apagar dados de um lead a pedido | direito do titular | P2 | P | ação no painel |
| FC-019 | qualidade | Testes de rota para leads, kanban, chat de captação e automações | 7 arquivos de teste | P1 | M | 40 testes no CI |
| FC-020 | qualidade | Teste de integração com banco no CI (serviço PostgreSQL) | teste de recorrência não roda | P2 | M | teste de recorrência no CI |
| FC-021 | qualidade | Teste E2E do chat público até o lead no kanban | fluxo principal | P2 | M | Playwright verde |
| FC-022 | infraestrutura | Monitoramento externo e alerta (site e API) | saber antes do cliente | P1 | P | alerta após 3 falhas |
| FC-023 | infraestrutura | Remover o curinga DNS sem uso (decisão do Charles) | superfície desnecessária | P3 | P | registro removido |
| FC-024 | qualidade | Remover modelos sem uso do schema após conferir referências | schema menor | P3 | M | lista de modelos removidos com migração |
| FC-025 | UX | Tempo de primeira resposta e leads sem dono destacados no painel | resposta rápida vende | P1 | P | indicador no painel |
| FC-026 | UX | Notificação ao vendedor (push ou WhatsApp interno) quando chega lead | lead esfria | P1 | M | notificação em menos de 1 minuto |
| FC-027 | produto | Distribuição de leads por regra (região, produto, rodízio) | equipe com representantes | P2 | M | regra configurável |
| FC-028 | produto | Campos do lead próprios do agro (rebanho, número de animais, região) configuráveis | qualificação | P2 | M | campos personalizados |
| FC-029 | produto | Relatório mensal de origem e conversão de leads | prova de valor ao cliente | P2 | M | PDF mensal |
| FC-030 | marketing/SEO | Conferir SEO do site do cliente (títulos, dados estruturados de produto, velocidade) | mais leads orgânicos | P2 | M | relatório Lighthouse acima de 90 |
| FC-031 | produto | IA real e útil: resumo da conversa e sugestão de resposta com modelo de linguagem, com custo controlado | IA honesta | P3 | M | resumo gerado em conversa real; custo por mês medido |
| FC-032 | produto (genérico) | Decidir a fusão no MetalGest (Vendas) ou produto separado | direção | P0 | P | decisão registrada |
| FC-033 | produto (genérico) | Extrair captação (chat V3, formulário, lead parcial) para um pacote reaproveitável | portar para o MetalGest | P1 | G | pacote usado pelos dois apps |
| FC-034 | produto (genérico) | Fluxo do chat configurável por empresa (perguntas, opções, campos capturados) em vez de código | cada indústria pergunta coisas diferentes | P1 | G | fluxo editável no painel |
| FC-035 | produto (genérico) | Widget de chat instalável em qualquer site por uma linha de script | captação fora do mini-site | P1 | M | widget em site externo grava lead |
| FC-036 | produto (genérico) | Kanban de leads com companyId dentro do MetalGest | multiempresa | P1 | G | duas empresas isoladas por teste |
| FC-037 | produto (genérico) | Converter lead em cliente e orçamento do MetalGest com um clique | o diferencial | P1 | M | lead vira orçamento com dados preenchidos |
| FC-038 | produto (genérico) | WhatsApp oficial multiempresa (um número por empresa, embedded signup) | produto vendável | P2 | G | duas empresas com números próprios |
| FC-039 | vendas/cobrança | Franquia ou repasse das mensagens do WhatsApp oficial na cobrança | custo por mensagem | P2 | M | consumo mostrado e cobrado |
| FC-040 | produto (genérico) | Recontato automático (recorrência) portado com modelos aprovados | reativar lead | P2 | M | regra de recontato funcionando |
| FC-041 | produto (genérico) | Mini-site de catálogo opcional (a partir do editor da landing) | quem não tem site | P3 | G | site publicado em subdomínio |
| FC-042 | onboarding | Assistente: conectar WhatsApp, instalar widget, primeiro fluxo pronto por segmento | ativação | P2 | M | conta nova recebe 1º lead em 1 dia |
| FC-043 | segurança | Limite de taxa e captcha leve no chat público | spam de leads | P1 | P | teste de 429; leads falsos bloqueados |
| FC-044 | segurança | Revisar chaves de API e webhooks (escopo, rotação, assinatura das entregas) | integração segura | P2 | M | entrega assinada e conferível |
| FC-045 | suporte | Manual curto para a equipe do cliente | uso correto | P2 | P | manual entregue |
| FC-046 | marketing/SEO | Caso de uso da Ferraco (com autorização) na landing do MetalGest | prova social | P3 | P | página publicada |

---

## 8. Roteiro em fases

### Fase 0: reduzir risco (semana 1)
- **Objetivo:** deploy com validação, repositório protegido, promessas honestas, backup.
- **Itens:** FC-001, FC-002, FC-003, FC-004, FC-005, FC-006, FC-007, FC-032.
- **Critério de saída:** CI com validação na main; repositório privado ou revisado; nenhuma tela com "IA" falsa; backup testado; decisão da fusão registrada.

### Fase 1: estabilizar para o cliente (semanas 2 a 5)
- **Objetivo:** sistema confiável e medido.
- **Itens:** FC-008, FC-009, FC-010, FC-012, FC-013, FC-016, FC-017, FC-019, FC-022, FC-025, FC-026, FC-043.
- **Critério de saída:** tipos sem erro, rollback testado, histórico de WhatsApp guardado, painel com tempo de primeira resposta.

### Fase 2: WhatsApp oficial e módulo genérico (semanas 6 a 12)
- **Objetivo:** sair da biblioteca não oficial e levar a captação ao MetalGest.
- **Itens:** FC-014, FC-015, FC-033, FC-034, FC-035, FC-036, FC-037, FC-011, FC-018, FC-020, FC-021, FC-027, FC-028, FC-029.
- **Critério de saída:** Ferraco na API oficial; MetalGest Vendas em teste com 3 empresas.

### Fase 3: crescimento
- **Objetivo:** módulo vendável em escala.
- **Itens:** FC-038, FC-039, FC-040, FC-041, FC-042, FC-044, FC-030, FC-031, FC-023, FC-024, FC-045, FC-046.
- **Critério de saída:** 10 empresas pagando o plano com Vendas.

---

## 9. Plano de execução para o Claude Code

Regras gerais: siga o `CLAUDE.md` do repositório; uma branch e um PR por tarefa; rode `npm run type-check`, `npm run build` e `cd apps/backend && npm run test` antes do PR; não versione segredos (o `.env` da raiz só tem variáveis `VITE_` e `NODE_ENV`, conferido no piloto); push na `main` dispara o deploy de `.github/workflows/deploy-vps.yml`. O WhatsApp do cliente está em produção: nada que reinicie ou apague a pasta de sessões (`/app/sessions`) sem aviso.

### Tarefa 1: honestidade das telas e dos envios
- **Fecha:** FC-004, FC-005.
- **Arquivos:** telas do frontend que mostram "IA" (buscar por "IA", "Inteligência"), `apps/backend/src/modules/ai/ai.service.ts`, `modules/communications/communications.service.ts`, `modules/integrations/integrations.service.ts`.
- **Aceite:** nenhuma tela promete IA; em produção, envio sem chave responde erro claro.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. (1) O módulo apps/backend/src/modules/ai/ai.service.ts faz análise por heurística (comentário nas linhas 55-56). Troque, nas telas do frontend, os textos "IA", "Inteligência Artificial" e equivalentes por "análise automática", sem mudar a lógica. (2) Em modules/communications/communications.service.ts (linhas 303-305, 347-349, 387-388) e modules/integrations/integrations.service.ts (338, 344), o código simula sucesso quando falta a chave. Mantenha a simulação só com NODE_ENV diferente de production; em produção, retorne erro com mensagem clara ("SendGrid não configurado") e mostre no frontend. Testes unitários para os dois comportamentos.
```

### Tarefa 2: deploy seguro (chave do servidor e rollback)
- **Fecha:** FC-003, FC-009.
- **Arquivos:** `.github/workflows/deploy-vps.yml`.
- **Aceite:** `known_hosts` vindo de um secret (nome sugerido `VPS_KNOWN_HOSTS`, valor configurado pelo Charles); SHA anterior guardado; nova versão sobe antes de derrubar a antiga; health falhou, volta.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. No .github/workflows/deploy-vps.yml: (1) troque StrictHostKeyChecking=no e UserKnownHostsFile=/dev/null (linhas 179, 190, 578) por um known_hosts escrito a partir do secret VPS_KNOWN_HOSTS (não invente o valor; documente no README como gerá-lo com ssh-keyscan). (2) Reorganize o deploy para: guardar o SHA em produção em .previous-deployed-sha antes de mudar; subir a versão nova; checar o health por até 2 minutos; se falhar, voltar ao SHA anterior e falhar o job; só no sucesso gravar .last-deployed-sha. Evite compose down antes do up. Não mexa na pasta de sessões do WhatsApp. Explique no PR como testar com uma versão quebrada de propósito.
```

### Tarefa 3: tipos do frontend no CI e limpeza
- **Fecha:** FC-008, FC-010, FC-011, FC-012.
- **Arquivos:** arquivos com erro de tipo em `apps/frontend/src`, `apps/frontend/src/services/partialLeadService.ts`, `apps/backend/src/modules/chatbot/conversationFlow.ts` e `conversationFlowV2.ts`, workflow (job `validate`), `CLAUDE.md`.
- **Aceite:** `tsc --noEmit -p tsconfig.app.json` sem erro e no CI; arquivos mortos removidos; `CLAUDE.md` com 63 modelos.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. (1) Rode cd apps/frontend && npx tsc --noEmit -p tsconfig.app.json e corrija os cerca de 50 erros sem mudar comportamento (tipos corretos, nada de any genérico). Adicione esse comando ao job validate do workflow. (2) Apague apps/frontend/src/services/partialLeadService.ts (nenhum arquivo o importa; confirme com busca). (3) Confirme que só conversationFlowV3.ts é usado e remova conversationFlow.ts e conversationFlowV2.ts se não houver referência. (4) Atualize o CLAUDE.md: número real de modelos (63) e a regra de que o type-check do frontend roda no CI.
```

### Tarefa 4: histórico de WhatsApp no banco
- **Fecha:** FC-013.
- **Arquivos:** `services/whatsappListeners.ts`, `services/whatsappChatService.ts`, modelo `WhatsAppMessage` em `schema.prisma`, telas de chat.
- **Aceite:** mensagens recebidas e enviadas gravadas; conversa visível com o WhatsApp desconectado; sem duplicar ao rebuscar.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. Hoje as mensagens do WhatsApp não ficam no banco (arquitetura stateless). Passe a gravar cada mensagem recebida e enviada no modelo WhatsAppMessage (já existe em apps/backend/prisma/schema.prisma; ajuste com migração se faltar id externo único), ligando ao lead quando houver. Use o id da mensagem do WhatsApp como chave única para não duplicar. A tela de conversa lê do banco e completa com o WhatsApp quando conectado. Atualize a seção do CLAUDE.md sobre a arquitetura. Testes do serviço de gravação com mensagens repetidas.
```

### Tarefa 5: LGPD no chat e consentimento
- **Fecha:** FC-016, FC-017, FC-018, FC-043.
- **Arquivos:** `modules/chatbot/conversationFlowV3.ts` (etapa `marketing_consent`), `components/ChatWidget.tsx`, `pages/PublicChat.tsx`, serviço de leads.
- **Aceite:** consentimento gravado com data, texto e origem; link de privacidade no chat; descadastro por "SAIR"; exportar e apagar lead; limite e proteção contra spam no chat público.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. (1) Na etapa marketing_consent de apps/backend/src/modules/chatbot/conversationFlowV3.ts, grave o consentimento do lead com data, texto exato da pergunta, resposta e origem (site ou WhatsApp). (2) Adicione link para a política de privacidade no ChatWidget.tsx e em PublicChat.tsx. (3) Mensagem "SAIR" ou "PARAR" no WhatsApp marca o lead como descadastrado e bloqueia automações (confira o que já existe nos testes de optOut). (4) No painel, ações "Exportar dados do lead" (JSON) e "Apagar lead" com confirmação. (5) Limite de taxa por IP e um campo invisível anti-robô no chat público, com teste de 429.
```

### Tarefa 6: painel de resposta rápida e aviso de lead novo
- **Fecha:** FC-025, FC-026.
- **Arquivos:** `pages/admin/AdminDashboard.tsx`, módulo `dashboard`, Socket.IO, notificações (modelo `Notification`).
- **Aceite:** indicador de tempo médio da primeira resposta e lista de leads sem resposta há mais de 1 hora; notificação em tempo real ao responsável.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. Calcule para cada lead o tempo até a primeira resposta humana (primeira mensagem enviada por usuário, não por automação). No AdminDashboard.tsx mostre o tempo médio da semana e a lista de leads sem resposta há mais de 1 hora. Quando um lead novo entra, emita um evento Socket.IO e crie uma Notification para o responsável (ou para todos os vendedores, se não houver dono), com som opcional no navegador. Testes do cálculo.
```

### Tarefa 7: extrair a captação para pacote reaproveitável (só após a decisão FC-032)
- **Fecha:** FC-033, FC-034, FC-035.
- **Arquivos:** novo `packages/lead-capture` com o motor de fluxo (a partir de `conversationFlowV3.ts`), o widget e os tipos; o Ferraco passa a usar o pacote.
- **Aceite:** o Ferraco funciona igual usando o pacote; o fluxo é um JSON configurável; o widget funciona num HTML externo de teste.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. Crie packages/lead-capture com: (1) um motor de fluxo de conversa que lê a definição de um JSON (passos, opções, próximo passo, campo capturado), migrando o conteúdo atual de apps/backend/src/modules/chatbot/conversationFlowV3.ts para um arquivo JSON equivalente; (2) o componente de chat do site extraído de ChatWidget.tsx, sem dependência de rotas do Ferraco; (3) um build do widget como script único que pode ser colocado em qualquer site e envia para uma URL configurável. O Ferraco passa a importar o pacote e deve se comportar igual (teste de que o fluxo JSON produz os mesmos passos e capturas do V3). O pacote não pode ter nada específico da Ferraco no código; textos e produtos ficam no JSON.
```

### Tarefa 8: WhatsApp oficial (Cloud API)
- **Fecha:** FC-014, FC-015.
- **Arquivos:** novo serviço `services/whatsappCloud.service.ts` atrás de uma interface comum com o `whatsappWebJS.service.ts`, webhook de recebimento, telas de conexão e modelos.
- **Aceite:** escolha do provedor por configuração; envio e recebimento pela API oficial em ambiente de teste da Meta; modelos de mensagem listados e usados no recontato.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. Crie uma interface WhatsAppProvider (enviar texto, enviar modelo, receber mensagem, status) e faça o whatsappWebJS.service.ts implementá-la sem mudar o comportamento. Crie whatsappCloud.service.ts implementando a mesma interface com a WhatsApp Cloud API oficial da Meta: envio de texto dentro da janela de 24 h, envio de modelo aprovado fora dela, webhook com verificação de assinatura (segredo em variável de ambiente, nome WHATSAPP_CLOUD_APP_SECRET, sem valor no código). O provedor é escolhido por WHATSAPP_PROVIDER. As automações e o recontato passam a usar modelos quando fora da janela. Testes com respostas simuladas da API.
```

### Tarefa 9: backup e monitoramento
- **Fecha:** FC-006, FC-022.
- **Arquivos:** `docker-compose.vps.yml`, scripts de backup, workflow agendado.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. (1) Backup diário do PostgreSQL e da pasta de sessões do WhatsApp (/app/sessions), compactado, 14 dias de retenção, cópia para destino S3 compatível configurado por variáveis; documente a restauração em docs/BACKUP.md. (2) Workflow agendado a cada 10 minutos que chama https://metalurgicaferraco.com.br e o endpoint de health da API, abrindo issue após 3 falhas e fechando ao voltar.
```

### Tarefa 10: testes de rota e E2E
- **Fecha:** FC-019, FC-020, FC-021.
- **Arquivos:** `apps/backend/src/**/__tests__`, workflow (serviço PostgreSQL), Playwright.

```text
Prompt para o Claude Code:
Siga o CLAUDE.md. (1) Escreva testes de rota com supertest para leads, kanban, notas, tags, chat de captação e automações (meta 40 testes). (2) No job validate, suba um serviço PostgreSQL e rode também o teste de integração de recorrência. (3) Um teste Playwright: visitante abre o site, responde o chat até o fim e o lead aparece no kanban do painel.
```

---

## 10. Métricas de sucesso

| Métrica | Como medir | Meta Fase 1 | Meta Fase 2 |
|---|---|---|---|
| Leads por mês (cliente) | banco | medir a base | +20% sobre a base |
| Tempo médio da primeira resposta | painel (Tarefa 6) | menos de 1 h | menos de 15 min |
| Conversão lead em orçamento | funil | medir | +10% |
| Deploys com volta automática testada | CI | 1 teste | todos os deploys |
| Disponibilidade | monitor | 99% | 99,5% |
| Empresas no MetalGest Vendas | MetalGest | | 3 em teste, 10 pagantes na Fase 3 |

---

## 11. Riscos, dependências e decisões do Charles

**Decisões do Charles:**
1. **Fundir o núcleo comercial no MetalGest como "MetalGest Vendas"** (recomendado) ou criar produto separado (nomes livres: FabriLead, OrçaFabril, MetalVendas, CampoLead).
2. Autorizar o push do commit do piloto 0fe598a.
3. Tornar o repositório privado.
4. Conversar com a Metalúrgica Ferraco sobre o risco do WhatsApp não oficial e sobre migrar para a API oficial (custo por mensagem, verificação da empresa na Meta).
5. Contrato com o cliente: de quem é o código, e se ele pode virar base de produto vendido a outras empresas (**importante antes da Tarefa 7**).
6. Autorização do cliente para usá-lo como caso de uso.
7. Configurar os secrets novos (known_hosts do servidor, chaves do WhatsApp oficial) e decidir sobre o curinga DNS.

**Riscos:**
- Banimento do número de WhatsApp do cliente enquanto usar a biblioteca não oficial.
- Direitos sobre o código: produto genérico feito a partir do sistema de um cliente pode exigir acordo.
- Custo do WhatsApp oficial por mensagem, cobrado também em serviço e utilidade desde 01/10/2026.
- Concorrência forte e barata em CRM genérico (Agendor gratuito até 3 usuários, RD gratuito até 4).

---

## 12. Fontes

Consultadas entre 12 e 13/12/2026.

- https://www.agendor.com.br/planos-precos/crm (13/12/2026)
- https://www.agendor.com.br/clientes/crm-para-industrias (13/12/2026)
- https://www.rdstation.com/precos-crm/ (13/12/2026)
- https://www.kommo.com/br/precos/compare-planos/ (cópia de 12/12/2026)
- https://www.jivochat.com.br/blog/reviews/crm/ploomes-crm-e-bom.html (publicado em 31/01/2025, lido em 13/12/2026)
- https://www.rdstation.com/nova-precificacao-meta-2026/ (13/12/2026)
- https://www.socialhub.pro/blog/baileys-wwebjs-venom-riscos-apis-whatsapp-nao-oficiais/ (publicado em 15/04/2026, lido em 13/12/2026)
- Conferência de domínios: ferramenta de disponibilidade do Hostinger, 13/12/2026.
- Contexto FUSE: `27-planos-de-produto/_contexto/ferraco.md` (inventário, matriz e registro do piloto).
