# Localizador de Processos Distribuídos — TRE-SE

> Sistema público de consulta aos processos distribuídos e redistribuídos no âmbito do Tribunal Regional Eleitoral de Sergipe.

## 📋 Visão geral

O **Localizador de Processos Distribuídos** é uma aplicação web desenvolvida em Angular para consulta de informações disponibilizadas pela API REST do PJe. O usuário seleciona uma data no calendário e a aplicação apresenta os processos distribuídos naquela data, incluindo partes, advogados, relator, origem, resumo e forma de distribuição.

Este documento foi elaborado como referência técnica para desenvolvedores, mantenedores, equipes de homologação e suporte.

## 🎯 Objetivos

- Consultar os processos distribuídos em uma data determinada.
- Exibir no calendário somente os dias com registros disponíveis no mês selecionado.
- Apresentar os dados em uma interface institucional, responsiva e acessível.
- Permitir o ajuste do tamanho da fonte sem alterar a estrutura da página.
- Separar regras de apresentação, modelos de dados e integração com o PJe.

## 🧭 Fluxo funcional

1. Ao abrir a aplicação, o componente consulta os dias com distribuições no mês atual.
2. O calendário recebe os dias disponíveis por meio de `dateFilter` e `dateClass`.
3. Dias sem processos permanecem desabilitados ou sem destaque.
4. Ao selecionar uma data válida, o sistema envia o valor no padrão `YYYY-MM-DD` à API.
5. Enquanto ocorre a consulta, é exibido um indicador de carregamento.
6. Conforme o resultado, a interface apresenta:
   - lista de processos encontrados;
   - informação de nenhum processo encontrado;
   - mensagem de erro quando a API não puder ser consultada.
7. Cada processo pode ser recolhido ou expandido para mostrar ou ocultar seus detalhes.

## 🏗️ Arquitetura

### Arquitetura adotada

O projeto adota uma arquitetura baseada em componentes standalone, organização por funcionalidades e centralização da integração HTTP em serviços. Essa estrutura foi escolhida para favorecer:

- baixo acoplamento;
- reutilização de componentes e tipos;
- manutenção facilitada;
- evolução independente das funcionalidades;
- testes por unidade;
- aderência às práticas modernas do Angular.

### Estrutura de diretórios

```text
src/
├── app/
│   ├── core/
│   │   ├── interceptors/
│   │   │   └── pje-auth.interceptor.ts
│   │   ├── models/
│   │   │   └── processo-distribuido.model.ts
│   │   └── services/
│   │       └── processo-pje.service.ts
│   ├── features/
│   │   └── consulta/
│   │       └── consulta-processos/
│   │           ├── consulta-processos.ts
│   │           ├── consulta-processos.html
│   │           ├── consulta-processos.scss
│   │           └── consulta-processos.spec.ts
│   ├── app.config.ts
│   ├── app.routes.ts
│   └── app.ts
├── environments/
│   ├── environment.ts
│   └── environment.development.ts
├── index.html
├── main.ts
└── styles.scss

public/
├── tre-se-logo.svg
├── logo.png
└── favicon.ico
```

### Responsabilidades

- `app.ts`: inicializa o componente raiz.
- `app.config.ts`: configura rotas, HTTP, interceptores, internacionalização e Angular Material.
- `app.routes.ts`: contém a configuração de rotas da aplicação.
- `core/models`: define os contratos TypeScript utilizados nas respostas da API.
- `core/services`: concentra as chamadas HTTP relacionadas ao PJe.
- `core/interceptors`: aplica automaticamente os cabeçalhos necessários às chamadas protegidas.
- `features/consulta`: contém o fluxo completo da consulta pública.
- `styles.scss`: define os estilos globais, reset e tema base.

## 🔧 Tecnologias utilizadas

- Angular 22
- TypeScript 6
- Angular Material
- Angular CDK
- RxJS
- SCSS
- Vitest
- Angular CLI
- PJe REST API

## 🌐 Configuração e integração com o PJe

### Ambientes

O projeto possui arquivos de ambiente separados:

- `src/environments/environment.ts`: ambiente de produção.
- `src/environments/environment.development.ts`: ambiente de desenvolvimento.

Durante o build de desenvolvimento, o Angular utiliza `environment.development.ts` conforme a substituição definida em `angular.json`.

### Proxy de desenvolvimento

Em desenvolvimento, as chamadas iniciadas por `/pje/seam/resource/rest` são encaminhadas pelo proxy para o servidor do TRE-SE:

```json
{
  "/pje/seam/resource/rest": {
    "target": "https://pje.tre-se.jus.br",
    "secure": true,
    "changeOrigin": true
  }
}
```

O proxy reduz problemas de origem cruzada em ambiente local e evita que a URL completa do PJe seja incorporada diretamente ao código da interface.

### Endpoints consumidos

#### Quantidade de processos por dia

```text
GET /quantidadeProcessosDistribuidosPorDia
```

Parâmetros:

| Parâmetro |   Tipo | Obrigatório | Descrição                  |
| --------- | -----: | ----------: | -------------------------- |
| `ano`     | number |         Sim | Ano no formato YYYY        |
| `mes`     | number |         Sim | Mês no intervalo de 1 a 12 |

Resposta esperada:

```json
{
  "distribuidos": [
    { "dia": 2, "quantidade": 1 }
  ],
  "total": 1
}
```

#### Processos distribuídos por data

```text
GET /processosDistribuidos
```

Parâmetro:

| Parâmetro |   Tipo | Obrigatório | Descrição                      |
| --------- | -----: | ----------: | ------------------------------ |
| `data`    | string |         Sim | Data no padrão ISO: YYYY-MM-DD |

Resposta esperada:

```json
{
  "processos": [],
  "total": 0
}
```

## 🧩 Modelos de dados

Os principais contratos estão em `processo-distribuido.model.ts`.

### ProcessoDistribuido

Representa um processo disponibilizado pela API e contém:

- identificador interno;
- número do processo;
- classe processual;
- origem;
- relator;
- nome civil do relator;
- assunto;
- forma de distribuição;
- data e hora;
- lista de partes e integrantes;
- advogados associados aos integrantes.

### Advogado

Os advogados são apresentados pelo nome e, quando disponíveis, pelo número e pela unidade federativa da inscrição na OAB.

## 🔐 Segurança e credenciais

> ⚠️ Nunca disponibilize senha, token ou credencial real no repositório, README, capturas de tela ou histórico de commits.

O interceptor `pje-auth.interceptor.ts` está preparado para adicionar os dados de autenticação às requisições destinadas ao PJe. Atualmente o projeto contém parâmetros de autenticação no arquivo de ambiente de desenvolvimento.

Antes de colocar o projeto em produção, a equipe responsável deve:

1. Remover credenciais diretamente do código-fonte.
2. Revogar imediatamente qualquer credencial que já tenha sido versionada.
3. Utilizar autenticação gerenciada pelo servidor, aplicação intermediária ou cofre de segredos.
4. Impedir o envio de credenciais em bundles públicos do navegador.
5. Configurar HTTPS, TLS e políticas de segurança no ambiente institucional.
6. Aplicar controles adequados de CORS, CSP, logs, auditoria e tratamento de erros.

O arquivo de ambiente não deve ser utilizado para armazenar credenciais permanentes em uma aplicação pública.

## ♿ Acessibilidade e UX

A interface foi construída com prioridade à acessibilidade:

- uso de elementos semânticos como `header`, `section`, `main` e `aside`;
- idioma da página configurado como `pt-BR`;
- controles de fonte com `aria-label`;
- botão de expansão com `aria-expanded`;
- suporte à navegação por teclado fornecido pelos componentes Angular Material;
- datas e estados textuais apresentados em português;
- áreas de toque ampliadas em celulares;
- feedback visual para carregamento, erro e ausência de resultados;
- layout responsivo em três faixas: desktop, tablet e celular;
- quebra segura de nomes, números e textos longos;
- uso de SVG vetorial para a marca institucional.

O tema e os componentes de calendário estão configurados para o locale brasileiro.

## 📱 Responsividade

A interface utiliza SCSS, Grid e Flexbox.

- Acima de `900px`: layout em duas colunas, com calendário à esquerda e resultados à direita.
- Até `900px`: conteúdo principal organizado em uma coluna.
- Até `600px`: cabeçalho compacto, espaçamentos reduzidos e cards reorganizados.
- Até `380px`: ajustes adicionais para telas estreitas, áreas de toque e textos.

A solução evita larguras fixas nos componentes principais e utiliza `min-width: 0`, `overflow-wrap`, media queries e `object-fit` para prevenir vazamentos horizontais.

## 🎨 Identidade visual e favicon

O projeto utiliza recursos institucionais armazenados em `public`:

- `tre-se-logo.svg`: logo vetorial principal;
- `logo.png`: imagem PNG para compatibilidade e ícone Apple;
- `favicon.ico`: fallback para navegadores antigos.

No `index.html`, o favicon principal é configurado em SVG:

```html
<link rel="icon" type="image/svg+xml" sizes="any" href="/tre-se-logo.svg" />
<link rel="alternate icon" type="image/x-icon" href="/favicon.ico" />
<link rel="apple-touch-icon" href="/logo.png" />
```

O uso de SVG é recomendado por manter nitidez em diferentes densidades de tela e tamanhos.

## 🚀 Pré-requisitos

- Node.js compatível com o Angular 22.
- npm.
- Angular CLI 22 ou superior.
- Acesso de rede ao PJe institucional.
- Credenciais válidas, apenas em ambiente autorizado.

## ▶️ Instalação

Na raiz do projeto:

```bash
npm install
```

## 🖥️ Execução em desenvolvimento

```bash
npm start
```

A aplicação ficará disponível em:

```text
http://localhost:4200/
```

Também é possível utilizar diretamente:

```bash
ng serve
```

Para utilização do proxy configurado:

```bash
ng serve --proxy-config proxy.conf.json
```

## 🏭 Build de produção

```bash
npm run build
```

Os arquivos gerados serão armazenados em:

```text
dist/localizador-processos-distribuidos/
```

O build de produção aplica:

- minimização;
- otimização de código;
- geração de hashes;
- orçamentos de tamanho definidos em `angular.json`.

## 🧪 Testes

Execute os testes unitários:

```bash
npm test
```

Os testes utilizam Vitest e o ambiente de testes do Angular. Atualmente o projeto possui teste mínimo que confirma a criação do componente principal.

Para evoluir a cobertura, recomenda-se testar:

- inicialização e seleção automática da data;
- validação de dias com processos;
- navegação entre meses;
- estados de carregamento, sucesso e erro;
- remoção de advogados duplicados;
- formatação de integrantes;
- expansão e recolhimento de cards;
- limites de ajuste de fonte;
- formatação de datas para o padrão YYYY-MM-DD.

## 📦 Scripts disponíveis

| Comando         | Descrição                                    |
| --------------- | -------------------------------------------- |
| `npm start`     | Inicia o servidor de desenvolvimento         |
| `npm run build` | Gera o build de produção                     |
| `npm run watch` | Gera builds de desenvolvimento continuamente |
| `npm test`      | Executa os testes unitários                  |
| `npx ng serve`  | Executa o servidor Angular diretamente       |

## 🧱 Padrões de implementação

### Angular

- utilizar componentes standalone;
- preferir `inject()` para injeção de dependências;
- preferir signals para estado local reativo;
- utilizar `takeUntilDestroyed` em assinaturas que dependam do ciclo de vida;
- utilizar `track` em estruturas `@for`;
- manter templates legíveis e sem lógica complexa;
- importar diretamente os módulos utilizados pelo componente.

### TypeScript

- utilizar interfaces para contratos da API;
- evitar `any`;
- remover dados não utilizados;
- manter nomes em português conforme o domínio;
- documentar métodos públicos e regras de negócio relevantes.

### SCSS

- reutilizar variáveis CSS;
- evitar estilos globais desnecessários;
- encapsular estilos específicos do componente;
- organizar por seções e breakpoints;
- proteger elementos de overflow horizontal;
- testar estados ativos, desabilitados, expandidos e recolhidos.

### API

- construir parâmetros com `HttpParams`;
- tipar respostas HTTP;
- capturar erros sem apresentar detalhes técnicos ao cidadão;
- registrar detalhes técnicos no console somente para diagnóstico;
- manter o tratamento de estados carregando/erro/vazio explícito.

## ⚠️ Pontos conhecidos para evolução

- O ambiente de produção precisa ser parametrizado para comunicação com o PJe sem dependência da URL de desenvolvimento.
- Credenciais não devem permanecer no ambiente ou no bundle do navegador.
- O proxy deve ser substituído ou complementado por uma camada segura no servidor.
- Recomenda-se incluir testes automatizados das regras de calendário e integração HTTP.
- Os estados da API podem ser enriquecidos com mensagens específicas por código de retorno.
- O sistema pode receber cache, cancelamento de requisições concorrentes e skeleton de carregamento.
- Pode ser necessário revisar o tamanho dos cards e a densidade textual em celulares.

## ✅ Checklist antes de homologar

- Executar `npm run build` sem erros.
- Executar `npm test`.
- Testar as três larguras principais: desktop, tablet e celular.
- Validar calendário em diferentes meses e anos.
- Validar data inicial com processo e data sem processo.
- Validar estados de carregamento, retorno vazio e indisponibilidade.
- Testar navegação por teclado.
- Validar ajuste de fonte entre 85% e 125%.
- Confirmar que nenhuma credencial será enviada ou exposta.
- Validar HTTPS, proxy, CORS e CSP.
- Confirmar identidade visual aprovada pelo órgão.
- Validar favicon em Chrome, Edge, Firefox e dispositivos móveis.

## 🧾 Manutenção e apoio

Ao abrir uma demanda de correção ou melhoria, registre:

- descrição do comportamento observado;
- comportamento esperado;
- ambiente e versão do navegador;
- tamanho da tela ou dispositivo;
- data consultada;
- resposta da API, quando autorizada;
- passos para reprodução;
- capturas ou vídeos;
- evidências de log que não contenham dados sensíveis.

## 📄 Licença e uso institucional

Este projeto é destinado à consulta pública e ao uso institucional. Antes de distribuir o código ou publicar imagens, marcações e dados obtidos da API, confirme as autorizações, classificações e políticas vigentes do Tribunal Regional Eleitoral de Sergipe.
