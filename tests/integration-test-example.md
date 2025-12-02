# Exemplo de Teste de Integração

Este é um exemplo de como criar testes de integração usando uma aplicação externa (TypeScript/JavaScript) que interage com o contrato na blockchain.

## Diferença entre Testes Unitários e Testes de Integração

### Testes Unitários (Move)
- ✅ Rápidos e gratuitos
- ✅ Testam lógica isolada
- ✅ Executam localmente
- ❌ Não testam interação real com blockchain
- ❌ Não testam rede/consenso

### Testes de Integração (Aplicação Externa)
- ✅ Testam fluxo completo end-to-end
- ✅ Testam interação real com blockchain
- ✅ Podem testar múltiplos contratos juntos
- ❌ Mais lentos
- ❌ Custam gas (em testnet/mainnet)

## Exemplo: Teste de Integração em TypeScript

```typescript
// tests/integration/credit.test.ts
import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { MIST_PER_SUI } from '@mysten/sui.js/utils';

describe('Credit Contract Integration Tests', () => {
  const client = new SuiClient({ url: getFullnodeUrl('testnet') });
  const PACKAGE_ID = process.env.PACKAGE_ID || '0x...'; // Configure no .env
  
  let keypair: Ed25519Keypair;
  let address: string;

  beforeAll(async () => {
    // Carregar keypair de teste usando TEST_PRIVATE_KEY (formato bech32)
    const privateKey = process.env.TEST_PRIVATE_KEY!;
    // Decodificar bech32 e criar keypair
    // ... (ver credit.test.ts para implementação completa)
    address = keypair.getPublicKey().toSuiAddress();
    
    // Verificar se tem SUI para gas
    const coins = await client.getCoins({ owner: address });
    if (coins.data.length === 0) {
      throw new Error('No SUI coins found. Get some from faucet first.');
    }
  });

  it('should create a credit request', async () => {
    const txb = new TransactionBlock();
    
    // Chamar função do contrato
    txb.moveCall({
      target: `${PACKAGE_ID}::credit::createCreditRequest`,
      arguments: [
        txb.pure.u64(1000000000), // 1 SUI em MIST
        txb.pure.string('Test credit request'),
      ],
    });

    // Executar transação
    const result = await client.signAndExecuteTransactionBlock({
      signer: keypair,
      transactionBlock: txb,
      options: {
        showEffects: true,
        showObjectChanges: true,
      },
    });

    expect(result.effects?.status.status).toBe('success');
    
    // Verificar se CreditRequest foi criado
    const createdObjects = result.objectChanges?.filter(
      (change) => change.type === 'created'
    );
    expect(createdObjects?.length).toBeGreaterThan(0);
  });

  it('should add a loan to credit request', async () => {
    // Primeiro criar uma credit request
    const createTxb = new TransactionBlock();
    createTxb.moveCall({
      target: `${PACKAGE_ID}::credit::createCreditRequest`,
      arguments: [
        createTxb.pure.u64(1000000000),
        createTxb.pure.string('Test'),
      ],
    });

    const createResult = await client.signAndExecuteTransactionBlock({
      signer: keypair,
      transactionBlock: createTxb,
    });

    // Obter ID do CreditRequest criado
    const creditRequestId = createResult.objectChanges?.find(
      (change) => change.type === 'created' && change.objectType?.includes('CreditRequest')
    )?.objectId;

    expect(creditRequestId).toBeDefined();

    // Obter uma moeda SUI para o empréstimo
    const coins = await client.getCoins({ owner: address });
    const coinId = coins.data[0].coinObjectId;

    // Adicionar empréstimo
    const addLoanTxb = new TransactionBlock();
    addLoanTxb.moveCall({
      target: `${PACKAGE_ID}::credit::addLoan`,
      arguments: [
        addLoanTxb.object(creditRequestId!),
        addLoanTxb.object(coinId),
        addLoanTxb.pure.u64(500000000), // 0.5 SUI
      ],
    });

    const addLoanResult = await client.signAndExecuteTransactionBlock({
      signer: keypair,
      transactionBlock: addLoanTxb,
    });

    expect(addLoanResult.effects?.status.status).toBe('success');
  });

  it('should execute credit request when fully funded', async () => {
    // Implementar teste completo de execução
    // 1. Criar credit request
    // 2. Adicionar empréstimos até completar
    // 3. Executar credit request
    // 4. Verificar que os fundos foram transferidos
  });
});
```

## Setup para Testes de Integração

### 1. Instalar Dependências

```bash
npm install --save-dev @mysten/sui.js jest @types/jest ts-jest
```

### 2. Configurar Jest

```json
// jest.config.json
{
  "preset": "ts-jest",
  "testEnvironment": "node",
  "testMatch": ["**/tests/integration/**/*.test.ts"]
}
```

### 3. Variáveis de Ambiente

```bash
# .env.test
TEST_PRIVATE_KEY="suiprivkey1..."  # Chave privada no formato bech32
SUI_NETWORK=testnet
# ⚠️  NUNCA commite este arquivo com chaves privadas reais!
PACKAGE_ID=0x...  # Seu Package ID após deploy
```

## Quando Usar Cada Tipo

### Use Testes Unitários (Move) quando:
- ✅ Desenvolvendo o contrato
- ✅ Testando lógica específica rapidamente
- ✅ Validando edge cases
- ✅ Fazendo TDD (Test-Driven Development)

### Use Testes de Integração (Aplicação) quando:
- ✅ Validando fluxo completo antes de mainnet
- ✅ Testando interação entre múltiplos contratos
- ✅ Validando comportamento em rede real
- ✅ Testando performance e gas costs

## Resumo

- **Testes Move**: Testam o "código" do contrato
- **Testes de Integração**: Testam o "comportamento" do contrato na blockchain

Ambos são importantes e complementares!

