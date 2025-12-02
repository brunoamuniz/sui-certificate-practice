# Guia de Deploy - Sistema de Crédito Sui

## Pré-requisitos

### 1. Instalar o Sui CLI

**macOS/Linux:**
```bash
curl -fsSL https://get.sui.io | sh
source $HOME/.sui/sui_env
```

**Ou usando Homebrew (macOS):**
```bash
brew install sui
```

### 2. Verificar Instalação
```bash
sui --version
```

## Configuração Inicial

### 1. Criar uma Carteira (Wallet)
```bash
sui client new-address ed25519
```

Isso criará uma nova carteira e exibirá:
- **Address**: Sua endereço da carteira
- **Recovery Phrase**: Guarde isso em segurança!

### 2. Configurar para Testnet
```bash
sui client switch --env testnet
```

### 3. Obter SUI para Gas (Testnet)

Você precisa de SUI tokens para pagar as taxas de transação:

1. **Faucet da Testnet**: Acesse https://docs.sui.io/guides/developer/getting-started/get-coins
2. Ou use o comando:
```bash
curl --location --request POST 'https://faucet.testnet.sui.io/gas' \
--header 'Content-Type: application/json' \
--data-raw '{
    "FixedAmountRequest": {
        "recipient": "SEU_ENDERECO_AQUI"
    }
}'
```

Substitua `SEU_ENDERECO_AQUI` pelo endereço da sua carteira.

### 4. Verificar Saldo
```bash
sui client gas
```

## Compilar o Projeto

Antes de fazer deploy, você precisa compilar o código:

```bash
sui move build
```

Isso criará os arquivos de build na pasta `build/`.

## Fazer o Deploy

### Opção 1: Deploy Simples (Recomendado para Testnet)
```bash
sui client publish --gas-budget 100000000
```

O `--gas-budget` define o orçamento máximo de gas (100 SUI neste caso).

### Opção 2: Deploy com Mais Opções
```bash
sui client publish \
  --gas-budget 100000000 \
  --json
```

O flag `--json` retorna o resultado em formato JSON.

### Opção 3: Deploy e Obter Detalhes
```bash
sui client publish --gas-budget 100000000 --json | jq
```

## Após o Deploy

O comando retornará informações importantes:

- **Package ID**: ID único do seu pacote publicado
- **Published Objects**: IDs dos objetos criados
- **Transaction Digest**: Hash da transação

### Exemplo de Output:
```
Transaction Digest: <DIGEST>
Published Objects:
  - PackageID: <PACKAGE_ID>
  - UpgradeCap: <UPGRADE_CAP_ID>
```

## Verificar o Deploy

### 1. Ver Detalhes do Pacote
```bash
sui client object <PACKAGE_ID>
```

### 2. Ver Transação
```bash
sui client tx <TRANSACTION_DIGEST>
```

### 3. Explorar no Sui Explorer
Acesse: https://testnet.sui Explorer/
Cole o Package ID ou Transaction Digest para visualizar no explorador.

## Atualizar o Endereço no Move.toml

Após criar sua carteira, você pode querer atualizar o `Move.toml`:

```toml
[addresses]
defi = "SEU_ENDERECO_AQUI"  # Substitua pelo seu endereço
sui = "0x2"
```

Depois disso, você precisará publicar novamente.

## Interagir com o Contrato

Após o deploy, você pode chamar as funções:

### 1. Criar uma Solicitação de Crédito
```bash
sui client call \
  --package <PACKAGE_ID> \
  --module credit \
  --function createCreditRequest \
  --args 1000000000 "Compra de equipamentos" \
  --gas-budget 10000000
```

### 2. Adicionar um Empréstimo
```bash
sui client call \
  --package <PACKAGE_ID> \
  --module credit \
  --function addLoan \
  --args <CREDIT_REQUEST_ID> <COIN_ID> 300000000 \
  --gas-budget 10000000
```

## Troubleshooting

### Erro: "Insufficient gas"
- Obtenha mais SUI do faucet
- Aumente o `--gas-budget`

### Erro: "Compilation failed"
- Execute `sui move build` primeiro
- Verifique se todas as dependências estão corretas

### Erro: "Address not found"
- Verifique se você está na rede correta: `sui client active-env`
- Certifique-se de ter SUI na carteira

## Deploy em Mainnet

⚠️ **ATENÇÃO**: Para deploy em mainnet, você precisa:

1. Mudar para mainnet:
```bash
sui client switch --env mainnet
```

2. Obter SUI real (não do faucet!)

3. Publicar com cuidado:
```bash
sui client publish --gas-budget 100000000
```

## Recursos Úteis

- **Documentação Oficial**: https://docs.sui.io
- **Sui Explorer Testnet**: https://testnet.sui.io/
- **Sui Discord**: https://discord.gg/sui

