# Teste Técnico Full-Stack — Sistema de Estacionamento

Aplicação full-stack para gestão simplificada de estacionamento, com cadastro de clientes, veículos, importação CSV e geração de faturamento mensal.

## Stack utilizada

* **Backend:** .NET 8 Web API
* **ORM:** Entity Framework Core
* **Banco de dados:** PostgreSQL
* **Frontend:** React + Vite
* **Estado/cache no frontend:** React Query
* **Roteamento:** React Router

A aplicação foi mantida na stack original do projeto, priorizando alterações pontuais, clareza de código e integração funcional entre frontend e backend.

---

## Como executar o projeto localmente

### 1. Banco de dados PostgreSQL

Crie um banco local chamado:

```bash
parking_test
```

Depois execute o script de criação e carga inicial:

```bash
psql -h localhost -U postgres -d parking_test -f scripts/seed.sql
```

Em ambiente Windows, o script também pode ser executado por uma ferramenta como DBeaver.

O arquivo `scripts/seed.sql` cria as tabelas necessárias e popula dados iniciais para clientes, veículos, histórico de associação veículo-cliente e exemplos para teste de faturamento proporcional.

---

### 2. Backend

Acesse a pasta do backend:

```bash
cd src/backend
```

Restaure as dependências:

```bash
dotnet restore
```

Execute a API:

```bash
dotnet run
```

Por padrão, a API fica disponível em:

```bash
http://localhost:5000
```

O Swagger pode ser acessado em:

```bash
http://localhost:5000/swagger
```

A connection string está configurada em `src/backend/appsettings.json`:

```json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=parking_test;Username=postgres;Password=postgres"
  }
}
```

Caso a senha local do PostgreSQL seja diferente, ajuste o campo `Password`.

---

### 3. Frontend

Acesse a pasta do frontend:

```bash
cd src/frontend
```

Instale as dependências:

```bash
npm install
```

Execute a aplicação:

```bash
npm run dev
```

A aplicação ficará disponível em:

```bash
http://localhost:5173
```

Caso necessário, configure a variável `VITE_API_URL` para apontar para outra URL da API.

---

## Estrutura principal

```text
/src/backend          API .NET 8
/src/frontend         Aplicação React com Vite
/scripts/seed.sql     Criação e carga inicial do banco
/scripts/exemplo.csv  Arquivo CSV de exemplo para importação
```

---

# Tarefas implementadas

## Tarefa 1 — Completar tela de Cliente

Foi implementada a edição de clientes no frontend, permitindo alterar:

* Nome
* Telefone
* Endereço
* Status de mensalista
* Valor da mensalidade

Também foi adicionada validação no backend para impedir duplicidade da combinação:

```text
Nome + Telefone
```

Quando já existe outro cliente com a mesma combinação, a API retorna conflito com mensagem clara para o usuário.

### Decisão técnica

A validação foi feita no backend para garantir consistência da regra de negócio independentemente da origem da requisição. O frontend apenas exibe a mensagem retornada pela API.

---

## Tarefa 2 — Completar tela de Veículos

Foi implementada a edição de veículos no frontend, permitindo alterar:

* Modelo
* Ano
* Cliente associado

A tela passou a ter modo de edição, botão de cancelar e atualização da lista após salvar.

### Decisão técnica

Foi utilizada a invalidação de queries do React Query para atualizar a lista após criação, edição ou exclusão, evitando recarregamento manual da página.

No backend, ao trocar o cliente de um veículo, também é atualizado o histórico de associação veículo-cliente.

---

## Tarefa 3 — Melhorar Upload CSV

A rotina de importação CSV foi melhorada para retornar um relatório mais claro.

Agora, em caso de erro, o retorno informa:

* Linha do erro
* Motivo do erro
* Conteúdo da linha processada

Também foi adicionado um parser simples para tratar campos com vírgula entre aspas, como endereços:

```text
"Rua A, 123"
```

O frontend deixou de exibir apenas o JSON bruto e passou a mostrar um resumo com:

* Quantidade processada
* Quantidade inserida
* Quantidade de erros
* Tabela com linha, motivo e conteúdo

### Decisão técnica

A validação foi mantida no backend, pois o CSV pode ser enviado por qualquer cliente HTTP. O frontend apenas apresenta o relatório de forma mais amigável.

Também foi ajustado o parse de valores decimais com `CultureInfo.InvariantCulture`, para interpretar corretamente valores como `189.90`, independentemente da configuração regional da máquina.

Além disso, veículos importados via CSV agora também geram o histórico inicial de associação veículo-cliente, mantendo compatibilidade com o faturamento proporcional.

---

## Tarefa 4 — Faturamento parcial

Foi implementada a regra de faturamento proporcional considerando os dias em que cada veículo esteve associado a cada cliente dentro da competência.

Para isso, foi criada a entidade:

```text
VeiculoClienteHistorico
```

E a tabela:

```text
veiculo_cliente_historico
```

Essa tabela registra:

* Veículo
* Cliente
* Data de início do vínculo
* Data de fim do vínculo

Quando um veículo é criado, é gerado um vínculo inicial com `Fim = null`.

Quando o veículo troca de cliente:

1. O vínculo atual é encerrado preenchendo o campo `Fim`.
2. Um novo vínculo é criado para o novo cliente com `Fim = null`.
3. O `ClienteId` atual do veículo é atualizado.

### Regra aplicada no faturamento

Para cada cliente mensalista, o serviço de faturamento:

1. Identifica o início e o fim da competência.
2. Busca os históricos de veículos que cruzam esse período.
3. Calcula a quantidade de dias em que o cliente teve veículo associado.
4. Calcula o valor proporcional:

```text
valor proporcional = valor mensalidade / dias do mês * dias com vínculo
```

5. Cria a fatura com observação informando o cálculo proporcional.
6. Vincula à fatura os veículos considerados no período.

### Exemplo

Se um cliente tem mensalidade de R$ 300,00 e teve veículo associado por 10 dias em um mês de 30 dias:

```text
300 / 30 * 10 = R$ 100,00
```

---

## Dados de teste para faturamento parcial

O seed inclui uma simulação de troca de cliente no meio do mês para o veículo:

```text
ABC1D23
```

Histórico criado:

```text
João Souza: 01/08/2025 até 18/08/2025
Maria Lima: a partir de 18/08/2025
```

Esse cenário permite validar a regra de faturamento proporcional usando a competência:

```text
2025-08
```

---

## Principais decisões técnicas

* Mantida a arquitetura original do projeto.
* Alterações feitas de forma incremental e pontual.
* Regras de negócio mantidas no backend.
* Frontend focado em usabilidade simples e mensagens claras.
* React Query utilizado para manter as listas atualizadas após mutações.
* Histórico de associação veículo-cliente criado para permitir cálculo correto de faturamento parcial.
* Seed atualizado para permitir execução do projeto do zero com a nova estrutura.
* Importação CSV ajustada para ser compatível com o faturamento proporcional.

---

## Validações realizadas

Foram validados os seguintes fluxos:

* Cadastro e edição de clientes
* Bloqueio de duplicidade por Nome + Telefone
* Cadastro e edição de veículos
* Troca de cliente associado ao veículo
* Criação e encerramento de histórico de vínculo
* Importação CSV com relatório de erros
* Geração de faturas por competência
* Faturamento proporcional baseado no histórico de vínculos
* Build do backend com sucesso

Comando executado para validação do backend:

```bash
dotnet build
```

Resultado:

```text
Compilação com êxito.
0 Aviso(s)
0 Erro(s)
```
