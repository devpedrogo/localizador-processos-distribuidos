# Arquitetura da API Intermediária para Consulta Pública

## 1. Contexto

O sistema **Localizador de Processos Distribuídos** deve permitir que cidadãos consultem processos sem informar login ou senha.

Atualmente, a aplicação Angular chama diretamente a API do PJe e utiliza credenciais técnicas armazenadas no arquivo `environment.development.ts`. Essas informações podem ser incluídas no bundle enviado ao navegador e, portanto, não devem ser utilizadas dessa forma em produção.

A interface atual confirma o modelo público esperado:

```text
https://apps.tre-se.jus.br/sadJudSadp/distribuicao/sessao.do?action=listarDistribuicao&data=02/12/2026
```

O cidadão consulta uma data pública, mas o serviço interno pode precisar autenticar a consulta junto ao PJe.

## 2. Arquitetura recomendada

```text
Cidadão
  │ HTTPS
  ▼
Angular
  │ HTTPS
  ▼
API intermediária institucional
  ├── validação de parâmetros
  ├── cache
  ├── credencial técnica no servidor
  ├── logs e auditoria
  └── controle de disponibilidade
  │ HTTPS / VPN / rede interna
  ▼
PJe REST ou serviço legado institucional
```

O navegador não deve conhecer a conta técnica utilizada para consultar o PJe.

Somente o backend intermediário deve:

- armazenar credenciais;
- autenticar no PJe;
- validar as consultas;
- tratar erros;
- normalizar respostas;
- aplicar limites e cache;
- gerar logs e métricas;
- esconder detalhes internos da API.

## 3. Tecnologia

Caso o ambiente institucional seja predominantemente Java, Spring Boot é uma opção natural. A tecnologia real pode ser definida pela equipe do TRE-SE.

O serviço intermediário deve oferecer:

- HTTPS;
- secret management;
- observabilidade;
- integração HTTP resiliente;
- testes automatizados;
- implantação em containers;
- configuração separada por ambiente.

Não é necessário criar uma plataforma completa. Um serviço pequeno e dedicado à consulta pública pode atender inicialmente ao cenário.

## 4. Estrutura sugerida

```text
backend/
├── controllers/
│   ├── ProcessosDistribuidosController.java
│   └── HealthController.java
├── services/
│   ├── PjeConsultaService.java
│   └── ProcessoCacheService.java
├── clients/
│   └── PjeRestClient.java
├── dtos/
│   ├── ProcessoDistribuidoResponse.java
│   └── QuantidadePorDiaResponse.java
├── infrastructure/
│   ├── secrets/
│   └── http/
├── config/
└── tests/
```

## 5. Endpoints intermediários

Sugestão inicial:

```http
GET /api/processos-distribuidos/quantidade-por-dia?ano=2026&mes=12
GET /api/processos-distribuidos?data=2026-12-02
GET /api/health
```

Exemplo de resposta para a quantidade mensal:

```json
{
  "distribuidos": [
    {
      "dia": 2,
      "quantidade": 1
    }
  ],
  "total": 1
}
```

O backend deve devolver somente os dados necessários ao frontend. Não devem ser enviados:

- credenciais;
- headers da autenticação;
- stack traces;
- URLs internas;
- detalhes de implantação;
- informações técnicas desnecessárias ao cidadão.

## 6. Integração com o PJe

O backend intermediário deve:

1. receber a data ou o período validado;
2. converter os parâmetros para o formato exigido pelo PJe;
3. obter a credencial técnica de um cofre ou variável protegida;
4. chamar o PJe ou o serviço legado autorizado;
5. aplicar timeout e retry limitado;
6. normalizar os dados;
7. devolver uma resposta JSON padronizada.

A API do PJe pode exigir autenticação por headers customizados:

```http
login: <login-tecnico>
senha: <senha-tecnica>
```

Também pode exigir HTTP Basic:

```http
Authorization: Basic <credencial-base64>
```

A forma exata deve seguir a documentação técnica validada pela equipe responsável.

## 7. Armazenamento seguro de credenciais

As credenciais não devem ser armazenadas no repositório Git, no frontend ou em arquivos distribuídos com o build.

Opções recomendadas:

- secret manager institucional;
- cofre de segredos;
- variáveis de ambiente fornecidas pela plataforma de execução;
- configuração gerenciada pelo sistema de containers;
- arquivo protegido com acesso restrito, apenas como solução temporária.

Exemplo conceitual de configuração:

```properties
pje.url=${PJE_API_URL}
pje.login=${PJE_API_LOGIN}
pje.senha=${PJE_API_SENHA}
```

Antes da implantação, as credenciais existentes no projeto devem ser revogadas e substituídas por credenciais exclusivas da integração. O histórico Git também deve ser analisado, pois remover uma credencial do arquivo atual não remove uma versão já commitada.

## 8. Proteção da API pública

Recomenda-se implementar:

- HTTPS obrigatório;
- CORS restrito aos domínios autorizados;
- CSP no frontend;
- validação rígida de data, ano e mês;
- timeout das integrações;
- rate limiting por IP;
- cache para consultas recorrentes;
- proteção contra varreduras excessivas;
- logs sem login, senha ou dados desnecessários;
- auditoria das operações administrativas;
- autenticação técnica separada da autenticação do cidadão.

## 9. Cache

Consultas relacionadas a processos distribuídos podem ser cacheadas por curto período, por exemplo cinco a quinze minutos.

Estratégia inicial:

- chave por data completa;
- chave por ano e mês;
- cache separado por ambiente;
- TTL curto ou ausência de cache para situações críticas;
- revisão periódica quando houver atualizações mais frequentes.

O Redis não é obrigatório no MVP. Pode-se começar com cache em memória e migrar para Redis caso sejam utilizadas várias instâncias do backend.

## 10. Resiliência

O backend intermediário deve possuir:

- timeout curto;
- retry limitado;
- circuit breaker;
- mensagens públicas genéricas;
- health check;
- métricas da latência do PJe;
- tracing por identificador de requisição;
- tratamento explícito de indisponibilidade.

Exemplo de comportamento:

```text
PJe indisponível
  → retornar 503
  → não expor detalhes técnicos
  → registrar a ocorrência
  → informar indisponibilidade temporária
```

## 11. Plano de implementação

### Fase 1 — Investigação

- confirmar os endpoints oficiais;
- confirmar o formato de autenticação;
- validar credenciais técnicas;
- confirmar ambiente de homologação;
- medir volume e tempo das consultas;
- comparar com o comportamento do serviço legado.

### Fase 2 — MVP seguro

- criar o backend intermediário;
- implementar quantidade mensal por dia;
- implementar consulta por data;
- obter credenciais por ambiente;
- remover credenciais do Angular;
- adicionar validação e timeout;
- disponibilizar em homologação.

### Fase 3 — Segurança e operação

- adicionar cache;
- adicionar rate limiting;
- adicionar observabilidade;
- configurar secret manager;
- configurar dashboard e alertas;
- revisar logs e auditoria.

### Fase 4 — Produção

- executar testes de carga;
- realizar homologação institucional;
- definir SLA e procedimento de incidente;
- realizar implantação gradual;
- validar que nenhuma credencial chega ao navegador;
- configurar a URL oficial no Angular;
- definir plano de rollback.

## 12. Alteração no Angular

O frontend deverá deixar de acessar diretamente o PJe.

A URL atual em `environment.development.ts` não deve ser consumida pelo navegador em produção.

Exemplo conceitual:

```typescript
private readonly baseUrl = '/api/processos-distribuidos';

buscarProcessosPorData(data: string) {
  const params = new HttpParams().set('data', data);

  return this.http.get<ProcessosDistribuidosResponse>(
    `${this.baseUrl}/processos`,
    { params }
  );
}
```

O interceptor `pjeAuthInterceptor` será removido ou substituído por outra responsabilidade adequada à autenticação da aplicação intermediária, caso essa autenticação seja necessária.

## 13. Critérios de aceite

- O cidadão continua consultando sem autenticação.
- Nenhuma credencial do PJe aparece no bundle Angular.
- Nenhuma credencial aparece no histórico Git.
- Nenhum endpoint administrativo do PJe é chamado pelo navegador.
- Todas as consultas passam pela API intermediária.
- Datas inválidas são rejeitadas.
- Respostas vazias são identificadas corretamente.
- Falhas não expõem detalhes internos.
- Logs não armazenam credenciais.
- O backend possui timeout e limite de consultas.
- Credenciais podem ser rotacionadas sem publicar nova versão do frontend.
- O sistema possui homologação, observabilidade e plano de operação.

## 14. Resultado esperado

Com essa arquitetura:

- o cidadão mantém o acesso público;
- login e senha deixam de integrar o frontend;
- a conta técnica pode ser rotacionada sem alterar o Angular;
- o PJe fica isolado da internet pública;
- o backend pode limitar, cachear e monitorar consultas;
- o frontend pode evoluir independentemente da integração;
- a solução fica adequada à homologação e à operação institucional.
