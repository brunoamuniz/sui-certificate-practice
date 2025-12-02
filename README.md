# Sistema de Crédito Sui - DeFi

Um sistema de crédito descentralizado construído na blockchain Sui que permite criar solicitações de crédito e receber empréstimos de múltiplos credores.

## 📋 Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Compilação](#compilação)
- [Testes](#testes)
- [Deploy](#deploy)
- [Uso](#uso)
- [Arquitetura](#arquitetura)
- [Contribuindo](#contribuindo)

## 🎯 Sobre o Projeto

Este projeto implementa um sistema de crédito peer-to-peer na blockchain Sui, onde:

- **Solicitantes** podem criar solicitações de crédito especificando o valor necessário e o motivo
- **Credores** podem contribuir com empréstimos parciais para completar uma solicitação
- **Execução** acontece automaticamente quando a solicitação está totalmente financiada

## ✨ Funcionalidades

- ✅ Criar solicitações de crédito com valor e motivo
- ✅ Adicionar múltiplos empréstimos de diferentes credores
- ✅ Validação automática de limites e fundos
- ✅ Execução automática quando totalmente financiado
- ✅ Eventos on-chain para rastreamento
- ✅ Testes unitários completos

## 📦 Pré-requisitos

- **Sui CLI** instalado (versão 1.61.2 ou superior)
- **Rust** (para compilação do Move)
- **Git** para clonar o repositório

### Instalar Sui CLI

**macOS (Homebrew):**
```bash
brew install sui
```

**Linux/macOS (Script):**
```bash
curl -fsSL https://get.sui.io | sh
source $HOME/.sui/sui_env
```

**Verificar instalação:**
```bash
sui --version
```

## 🚀 Instalação

1. **Clonar o repositório:**
```bash
git clone <repository-url>
cd sui-certificate-practice
```

2. **Verificar estrutura:**
```bash
ls -la
```

Você deve ver:
- `Move.toml` - Configuração do projeto
- `sources/` - Código fonte do contrato
- `tests/` - Testes unitários

## 📁 Estrutura do Projeto

```
sui-certificate-practice/
├── Move.toml              # Configuração do projeto Move
├── Move.lock              # Lock file de dependências
├── sources/
│   └── main.move          # Módulo principal do contrato
├── tests/
│   ├── test_credit.move   # Testes unitários Move
│   └── integration/       # Testes de integração TypeScript
│       ├── credit.test.ts # Testes de integração
│       ├── setup.ts       # Configuração dos testes
│       ├── env.example    # Exemplo de variáveis de ambiente
│       └── README.md      # Guia dos testes de integração
├── build/                 # Arquivos compilados (gerado)
├── package.json           # Dependências Node.js
├── tsconfig.json          # Configuração TypeScript
├── jest.config.js         # Configuração Jest
├── README.md              # Este arquivo
└── DEPLOY.md              # Guia detalhado de deploy
```

## 🔨 Compilação

Compile o projeto antes de fazer deploy:

```bash
sui move build
```

Isso irá:
- Baixar dependências (Sui framework)
- Compilar o código Move
- Gerar bytecode na pasta `build/`

**Resolução de problemas:**
- Se houver erros de compilação, verifique se todas as dependências estão corretas
- Certifique-se de estar usando a versão correta do Sui framework

## 🧪 Testes

### Testes Unitários (Move)

Os testes unitários são escritos em Move e testam a lógica do contrato localmente:

```bash
sui move test
```

**O que os testes cobrem:**
- ✅ Criação de solicitações de crédito
- ✅ Adição de empréstimos
- ✅ Validação de limites
- ✅ Execução de solicitações completas
- ✅ Cálculo de fundos faltantes
- ✅ Casos de erro (empréstimos excedentes, moedas insuficientes)

**Por que testes em Move?**
- ⚡ Rápidos e gratuitos (sem gas)
- 🎯 Testam lógica isolada
- 🔒 Executam localmente sem rede
- ✅ Ideais para desenvolvimento e TDD

### Testes de Integração (TypeScript)

Testes de integração em TypeScript que validam o contrato na blockchain real:

```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp tests/integration/env.example .env
# Edite o .env com seu PACKAGE_ID e TEST_PRIVATE_KEY (formato bech32)
# ⚠️  NUNCA commite o arquivo .env com informações sensíveis!

# Executar testes de integração
npm run test:integration
```

**Testes disponíveis:**
- ✅ Criação de solicitações de crédito
- ✅ Adição de empréstimos
- ✅ Execução de solicitações completas
- ✅ Validação de erros (empréstimos excedentes, solicitações incompletas)

📖 **Guia completo:** Veja `tests/integration/README.md` para instruções detalhadas.

**Alternativa - Testes via CLI:**

```bash
# Criar solicitação de crédito
sui client call \
  --package <PACKAGE_ID> \
  --module credit \
  --function createCreditRequest \
  --args 1000000000 "Compra de equipamentos" \
  --gas-budget 10000000
```

**Diferença:**
- **Testes Move**: Testam o "código" do contrato (local, rápido, gratuito)
- **Testes TypeScript**: Testam o "comportamento" na blockchain real (requer gas)
- **Testes via CLI**: Testes manuais na blockchain real

## 🚢 Deploy

### 1. Configurar Carteira

```bash
# Criar nova carteira
sui client new-address ed25519

# Configurar para testnet
sui client switch --env testnet
```

### 2. Obter SUI para Gas

Acesse o faucet: https://faucet.sui.io/?address=SEU_ENDERECO

Ou use o comando:
```bash
sui client faucet
```

### 3. Fazer Deploy

```bash
sui client publish --gas-budget 100000000 --json
```

**Após o deploy, você receberá:**
- `Package ID`: ID único do seu contrato
- `Transaction Digest`: Hash da transação
- `UpgradeCap`: Permissão para atualizar o contrato

**Exemplo de output:**
```json
{
  "packageId": "0x...",
  "transactionDigest": "..."
}
```

📖 **Guia completo:** Veja `DEPLOY.md` para instruções detalhadas.

## 💻 Uso

### Criar uma Solicitação de Crédito

```bash
sui client call \
  --package <PACKAGE_ID> \
  --module credit \
  --function createCreditRequest \
  --args 1000000000 "Compra de equipamentos" \
  --gas-budget 10000000
```

**Parâmetros:**
- `1000000000`: Valor em MIST (1 SUI = 1,000,000,000 MIST)
- `"Compra de equipamentos"`: Motivo da solicitação

### Adicionar um Empréstimo

```bash
sui client call \
  --package <PACKAGE_ID> \
  --module credit \
  --function addLoan \
  --args <CREDIT_REQUEST_ID> <COIN_ID> 500000000 \
  --gas-budget 10000000
```

**Parâmetros:**
- `<CREDIT_REQUEST_ID>`: ID do objeto CreditRequest
- `<COIN_ID>`: ID da moeda SUI a ser emprestada
- `500000000`: Valor do empréstimo em MIST

### Executar Solicitação de Crédito

```bash
sui client call \
  --package <PACKAGE_ID> \
  --module credit \
  --function executeCreditRequest \
  --args <CREDIT_REQUEST_ID> \
  --gas-budget 10000000
```

**Nota:** Só funciona quando a solicitação está totalmente financiada.

## 🏗️ Arquitetura

### Estruturas Principais

**CreditRequest:**
- `id`: Identificador único
- `amount`: Valor total solicitado
- `reason`: Motivo da solicitação
- `loans`: Lista de empréstimos recebidos

**Loan:**
- `id`: Identificador único
- `balance`: Saldo de SUI emprestado

### Funções Principais

1. **createCreditRequest**: Cria uma nova solicitação de crédito
2. **addLoan**: Adiciona um empréstimo à solicitação
3. **executeCreditRequest**: Executa a solicitação quando totalmente financiada
4. **getMissingFounds**: Calcula fundos faltantes (função auxiliar)

### Fluxo de Uso

```
1. Solicitante cria CreditRequest
   ↓
2. Credores adicionam Loans
   ↓
3. Quando total financiado
   ↓
4. Solicitante executa e recebe fundos
```

## 🔍 Explorar no Sui Explorer

Após fazer deploy, você pode visualizar o contrato no Sui Explorer:

- **Testnet**: https://testnet.sui.io/
- Cole o `Package ID` ou `Transaction Digest` para ver detalhes

## 🐛 Troubleshooting

### Erro: "Insufficient gas"
- Obtenha mais SUI do faucet
- Aumente o `--gas-budget`

### Erro: "Compilation failed"
- Execute `sui move build` primeiro
- Verifique se todas as dependências estão corretas

### Erro: "Address not found"
- Verifique se está na rede correta: `sui client active-env`
- Certifique-se de ter SUI na carteira

### Testes falhando
- Execute `sui move test` para ver erros detalhados
- Verifique se todas as funções `#[test_only]` estão corretas

## 📚 Recursos Úteis

- [Documentação Sui](https://docs.sui.io)
- [Move Language](https://move-language.github.io/move/)
- [Sui Explorer Testnet](https://testnet.sui.io/)
- [Sui Discord](https://discord.gg/sui)

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT.

## 👤 Autor

Bruno Amuniz

---

**Nota:** Este é um projeto educacional. Use com cuidado em produção e sempre faça auditorias de segurança antes de deploy em mainnet.

