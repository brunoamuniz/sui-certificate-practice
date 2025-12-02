# Testes de Integração TypeScript - Contrato de Crédito Sui

Testes de integração em TypeScript que validam o contrato na blockchain real (testnet/localnet).

## 📋 Pré-requisitos

1. **Node.js 18+** instalado
2. **Contrato deployado** na testnet ou localnet
3. **Carteira configurada** com SUI para gas

## 🚀 Instalação

1. **Instalar dependências:**

```bash
npm install
```

2. **Configurar variáveis de ambiente:**

Copie o arquivo de exemplo e preencha com seus valores:

```bash
cp tests/integration/env.example .env
```

Edite o arquivo `.env` na raiz do projeto:

```bash
# .env
# ⚠️  NUNCA commite este arquivo com informações sensíveis!
# ⚠️  O arquivo .env está no .gitignore e não será commitado
PACKAGE_ID=0x...  # Seu Package ID após deploy
SUI_NETWORK=testnet
TEST_PRIVATE_KEY=suiprivkey1...  # Chave privada no formato bech32 (OBRIGATÓRIO)
```

**Obter Package ID:**
```bash
# Após fazer deploy, o Package ID será exibido
sui client publish --gas-budget 100000000 --json | jq '.objectChanges[] | select(.type == "published") | .packageId'
```

**Obter TEST_PRIVATE_KEY:**
- Use uma carteira de teste dedicada (não use sua carteira principal!)
- Exporte a chave privada no formato bech32:
  ```bash
  sui keytool export --key-identity <address> --key-file <path-to-keystore>
  ```
- Ou obtenha diretamente do Sui CLI se configurado
- Obtenha SUI do faucet: https://faucet.sui.io/

## 🧪 Executar Testes

### Executar todos os testes de integração:

```bash
npm run test:integration
```

### Executar todos os testes:

```bash
npm test
```

### Executar teste específico:

```bash
npm test -- credit.test.ts
```

### Executar com mais detalhes:

```bash
npm test -- --verbose
```

## 📝 Testes Disponíveis

1. **createCreditRequest**: Cria uma solicitação de crédito
2. **addLoan**: Adiciona um empréstimo a uma solicitação
3. **addLoan - erro**: Valida erro ao exceder valor solicitado
4. **executeCreditRequest**: Executa uma solicitação totalmente financiada
5. **executeCreditRequest - erro**: Valida erro ao executar solicitação incompleta

## ⚙️ Configuração da Carteira

Certifique-se de que sua carteira de teste está configurada:

```bash
# Verificar saldo no Sui CLI (se usando mesma carteira)
sui client gas

# Obter SUI do faucet (testnet)
# Acesse: https://faucet.sui.io/?address=SEU_ENDERECO
```

## 🔧 Troubleshooting

### Erro: "No SUI coins found"
- Obtenha SUI do faucet: https://faucet.sui.io/
- Verifique se o endereço está correto
- Confirme que está usando testnet

### Erro: "Package ID not found"
- Verifique se o contrato foi deployado
- Confirme o Package ID no arquivo `.env`
- Verifique se está na rede correta (testnet/mainnet)

### Erro: "Transaction failed"
- Verifique se tem SUI suficiente para gas
- Confirme que os valores dos testes estão corretos
- Verifique os logs do erro para detalhes

### Erro de compilação TypeScript
- Execute `npm install` novamente
- Verifique se Node.js versão 18+ está instalada
- Limpe cache: `rm -rf node_modules package-lock.json && npm install`

## 📊 Diferença entre Testes Unitários e Integração

| Aspecto | Testes Unitários (Move) | Testes Integração (TypeScript) |
|---------|-------------------------|--------------------------------|
| **Execução** | Local (sem blockchain) | Blockchain real |
| **Velocidade** | Rápido (segundos) | Mais lento (minutos) |
| **Custo** | Gratuito | Custa gas |
| **Escopo** | Lógica do contrato | Fluxo completo |
| **Quando usar** | Durante desenvolvimento | Antes de mainnet |

## 🎯 Status dos Testes

- ✅ **Testes Unitários Move**: Funcionando (5/5 passando)
- ✅ **Testes de Integração TypeScript**: Disponíveis
- ✅ **Documentação**: Completa

## 📚 Recursos Úteis

- [Sui TypeScript SDK Docs](https://docs.sui.io/build/sui-typescript-sdk)
- [Sui Explorer Testnet](https://testnet.sui.io/)
- [Sui Discord](https://discord.gg/sui)
