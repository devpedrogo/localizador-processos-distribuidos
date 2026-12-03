# Guia de Implementação — API Intermediária

## Objetivo

Criar uma API intermediária que:

- funcione como consulta pública;
- não necessite login do cidadão;
- esconda as credenciais técnicas do PJe;
- entregue ao Angular somente dados necessários;
- permita cache, validação, monitoramento e tratamento de falhas;
- possa ser implantada inicialmente em homologação.

## Arquitetura

```text
Navegador Angular
        |
        | HTTPS
        v
API intermediária pública
        |
        | HTTPS / rede interna / VPN
        v
API REST do PJe
```

O navegador não chama o PJe diretamente.

O backend intermediário é responsável por:

- obter as credenciais técnicas;
- chamar o PJe;
- validar os parâmetros;
- normalizar as respostas;
- aplicar cache;
- limitar consultas;
- registrar logs;
- gerar métricas;
- devolver dados em JSON.

## Ordem recomendada de implementação

### Etapa 1 — Preparação

- [ ] Criar um projeto backend novo.
- [ ] Separar os ambientes de homologação e produção.
- [ ] Definir porta, domínio e URL base.
- [ ] Confirmar os endpoints oficiais do PJe.
- [ ] Confirmar o método de autenticação obrigatório.
- [ ] Definir os campos públicos da resposta.
- [ ] Definir os códigos de erro esperados.

A primeira versão pode ser mínima. Não implemente autenticação de cidadão nesta fase.

### Etapa 2 — Configuração segura

Credenciais não podem ficar no código-fonte.

Configure:

```properties
PJE_API_URL=...
PJE_API_LOGIN=...
PJE_API_PASSWORD=...
PJE_API_TIMEOUT_MS=5000
PJE_API_CACHE_TTL_MINUTES=10
```

Em produção, use:

- variáveis de ambiente fornecidas pela infraestrutura;
- secret manager;
- cofre de segredos;
- arquivo protegido com permissão restrita, somente como solução temporária.

Não utilize credenciais reais em:

- README;
- comentários;
- logs;
- testes versionados;
- variáveis expostas ao Angular;
- variáveis JavaScript públicas;
- Dockerfile;
- arquivos de exemplo commitados.

### Etapa 3 — Cliente HTTP do PJe

Implemente um cliente separado da camada pública.

O cliente deve:

- receber credenciais somente pelo ambiente;
- aplicar timeout;
- ler corretamente os códigos HTTP;
- converter respostas em DTO;
- não encaminhar exceções técnicas ao cidadão;
- registrar logs sem senha ou token.

Exemplo lógico:

```text
PjeClient
  ├── buscarQuantidadePorDia(ano, mes)
  └── buscarProcessosPorData(data)
```

Pseudocódigo:

```text
usar configuração interna
usar timeout configurado
adicionar autenticação exigida pelo PJe
buscar dados no PJe
converter resposta em DTO
retornar DTO ou gerar erro controlado
```

Se o PJe utilizar headers customizados, o backend adicionará:

```http
login: <credencial-interna>
senha: <credencial-interna>
```

Se utilizar HTTP Basic, o backend adicionará:

```http
Authorization: Basic <credencial-base64>
```

Os headers do PJe não podem ser enviados pelo Angular ou aparecer nas respostas públicas.

### Etapa 4 — Endpoints públicos

Sugestão inicial:

```http
GET /api/processos-distribuidos/quantidade-por-dia?ano=2026&mes=12
GET /api/processos-distribuidos?data=2026-12-02
GET /api/health
```

Não implemente diretamente a URL administrativa do PJe no Angular.

#### Endpoint mensal

Parâmetros:

| Parâmetro | Tipo    | Regras                                     |
| --------- | ------- | ------------------------------------------ |
| `ano`     | inteiro | Ano válido e dentro do intervalo permitido |
| `mes`     | inteiro | Número entre 1 e 12                        |

Resposta:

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

#### Endpoint diário

Parâmetros:

| Parâmetro | Tipo  | Regras                 |
| --------- | ----- | ---------------------- |
| `data`    | texto | Padrão ISO: YYYY-MM-DD |

Exemplo:

```http
GET /api/processos-distribuidos?data=2026-12-02
```

Resposta:

```json
{
  "processos": [],
  "total": 0
}
```

Cada item pode conter somente:

- identificador necessário;
- número;
- classe;
- origem;
- relator;
- assunto;
- distribuição;
- data e hora;
- partes;
- integrantes;
- advogados.

Não exponha campos administrativos internos sem necessidade.

### Etapa 5 — Validação

Implemente validação antes de consultar o PJe.

Validar:

- data completa;
- ano;
- mês;
- formato da data;
- datas inexistentes;
- mês fora do intervalo;
- texto inesperado;
- tamanho excessivo dos parâmetros;
- chamadas com múltiplos formatos incompatíveis.

Respostas inválidas devem ser padronizadas:

```json
{
  "codigo": "PARAMETRO_INVALIDO",
  "mensagem": "A data informada é inválida."
}
```

Não devolva:

- stack trace;
- caminho do arquivo;
- nome da classe Java/Node;
- URL interna;
- segredo;
- erro completo da biblioteca HTTP.

### Etapa 6 — Tratamento de erros

Implemente os seguintes cenários:

| Situação                        | Status HTTP sugerido |
| ------------------------------- | -------------------: |
| Consulta válida sem resultados  |                  200 |
| Parâmetro inválido              |                  400 |
| PJe indisponível                |                  503 |
| Timeout do PJe                  |                  504 |
| Muitos pedidos em curto período |                  429 |
| Endpoint inexistente            |                  404 |
| Erro interno inesperado         |                  500 |

Resposta pública genérica:

```json
{
  "codigo": "PJE_INDISPONIVEL",
  "mensagem": "O serviço está temporariamente indisponível. Tente novamente em alguns minutos."
}
```

Detalhes técnicos devem ficar apenas nos logs internos.

### Etapa 7 — Cache

Cacheie respostas repetidas.

Sugestão inicial:

- quantidade mensal: 10 minutos;
- lista diária: 5 minutos;
- endpoint inexistente: sem cache;
- parâmetros inválidos: sem cache;
- falhas do PJe: cache curto ou nenhum cache.

Chave recomendada:

```text
pje:quantidade:ano=2026:mes=12
pje:processos:data=2026-12-02
```

A implementação inicial pode utilizar cache em memória. Caso existam várias instâncias do backend, utilize Redis ou uma solução institucional equivalente.

Não coloque respostas públicas sensíveis em cache compartilhado sem políticas de retenção.

### Etapa 8 — Proteção da API

Configure:

- HTTPS obrigatório;
- CORS somente para domínios autorizados;
- CSP no Angular;
- headers de segurança;
- rate limiting;
- limite global de requisições;
- tamanho máximo da URL;
- timeout da aplicação;
- timeout da conexão com o PJe;
- timeout de leitura;
- limites de memória e tamanho de resposta;
- connection pooling;
- health check.

Exemplo inicial de limite:

```text
60 requisições por minuto por IP
```

Aumente ou reduza conforme testes de carga e uso real.

### Etapa 9 — Resiliência

Implemente:

- retry limitado;
- apenas para falhas temporárias;
- circuit breaker;
- timeout curto;
- cancelamento adequado de chamadas;
- fallback para cache válido, se permitido;
- health check independente da API do PJe;
- métricas de disponibilidade e latência.

Não faça retry ilimitado em um endpoint público. Isso pode multiplicar o tráfego e sobrecarregar o PJe.

### Etapa 10 — Observabilidade

Registre:

- tempo de resposta;
- status HTTP da API intermediária;
- status HTTP do PJe;
- quantidade de chamadas por data;
- cache hit e cache miss;
- tempo de timeout;
- circuit breaker aberto ou fechado;
- ID da requisição;
- erros de integração.

Nunca registre:

- login;
- senha;
- authorization header;
- token completo;
- segredo;
- payload administrativo interno.

Use tracing com um identificador que possa ser informado ao suporte sem expor dados.

### Etapa 11 — Testes

Implemente testes:

- cliente PJe com resposta válida;
- cliente PJe com erro 401;
- cliente PJe com timeout;
- cliente PJe com retorno vazio;
- data válida;
- data inválida;
- ano inválido;
- mês menor que 1;
- mês maior que 12;
- cache;
- cache expirado;
- circuito aberto;
- rate limiting;
- resposta sem dados;
- resposta com dados;
- serialização do DTO;
- ausência de credenciais na resposta pública.

Adicione teste garantindo que o JSON público não contenha os campos:

- login;
- senha;
- authorization;
- URL interna;
- token.

### Etapa 12 — Docker e implantação

Não coloque credenciais na imagem.

Exemplo conceitual:

```dockerfile
# Instalação e build
# Nenhuma credencial real deve ser inserida aqui.
```

Na implantação:

- forneça secrets por variável ou secret manager;
- execute com usuário não root;
- configure recursos mínimos e máximos;
- configure health check;
- configure readiness;
- configure logs externos;
- configure rollback;
- configure autoscaling somente após teste de carga.

### Etapa 13 — Integração com Angular

O Angular deve apontar para a API intermediária, não para o PJe.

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

buscarQuantidadePorMes(ano: number, mes: number) {
  const params = new HttpParams()
    .set('ano', ano.toString())
    .set('mes', mes.toString());

  return this.http.get<QuantidadePorMesResponse>(
    `${this.baseUrl}/quantidade-por-dia`,
    { params }
  );
}
```

O interceptor atual deve ser removido ou substituído. Ele não pode adicionar login e senha do PJe no navegador.

O arquivo `environment.ts` deve usar somente URLs públicas.

Exemplo:

```typescript
export const environment = {
  production: false,
  apiUrl: '/api/processos-distribuidos'
};
```

## 15. Checklist antes de publicar

- [ ] Nenhuma credencial existe no repositório frontend.
- [ ] Nenhuma credencial existe no repositório backend.
- [ ] Nenhuma credencial aparece no histórico Git.
- [ ] Nenhum segredo existe em Dockerfile ou compose público.
- [ ] A URL do PJe não chega ao navegador.
- [ ] Os headers do PJe não chegam ao navegador.
- [ ] O Angular chama apenas a API intermediária.
- [ ] Datas são validadas no backend.
- [ ] CORS está restrito.
- [ ] HTTPS está ativo.
- [ ] Timeout está configurado.
- [ ] Retry está limitado.
- [ ] Circuit breaker foi configurado.
- [ ] Cache foi testado.
- [ ] Rate limiting foi testado.
- [ ] Health check está disponível.
- [ ] Erros não expõem detalhes internos.
- [ ] Logs não possuem credenciais.
- [ ] Testes estão automatizados.
- [ ] A solução foi testada em homologação.
- [ ] Existe plano de rollback.
- [ ] Existe plano de renovação das credenciais.
- [ ] Existe monitoramento e alerta.

## 16. Respostas esperadas no DevTools

No navegador será possível ver:

- a URL da API intermediária;
- os parâmetros públicos;
- os headers HTTP da chamada pública;
- os DTOs públicos devolvidos pelo backend.

No navegador não deverá aparecer:

- login do PJe;
- senha do PJe;
- credencial HTTP Basic do PJe;
- URL administrativa interna;
- headers de autenticação do PJe;
- token técnico usado pelo backend.

## 17. Fluxo resumido

```text
1. Angular solicita uma data.
2. API intermediária valida a data.
3. API intermediária consulta o cache.
4. Se necessário, lê a credencial protegida.
5. API intermediária chama o PJe.
6. PJe autentica a integração no servidor.
7. API intermediária normaliza os dados.
8. API intermediária aplica cache.
9. Angular recebe apenas o DTO público.
```

A implementação desse fluxo mantém o cidadão sem login e impede a exposição das credenciais técnicas no navegador.
