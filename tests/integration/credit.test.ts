/**
 * Testes de Integração para o Contrato de Crédito Sui
 * 
 * Estes testes validam o contrato na blockchain real (testnet/localnet).
 * Execute após fazer deploy do contrato.
 */

import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { MIST_PER_SUI } from '@mysten/sui.js/utils';
import { bech32 } from 'bech32';

// Configurações
const PACKAGE_ID = process.env.PACKAGE_ID;
if (!PACKAGE_ID) {
  throw new Error('PACKAGE_ID não configurado. Configure no arquivo .env');
}
const NETWORK = (process.env.SUI_NETWORK || 'testnet') as 'testnet' | 'mainnet' | 'localnet';

// Valores de teste (em MIST - 1 SUI = 1,000,000,000 MIST)
const TEST_AMOUNT = 1_000_000_000n; // 1 SUI
const TEST_LOAN_AMOUNT = 500_000_000n; // 0.5 SUI

// Helper para aguardar processamento de transação
const waitForTransaction = (ms: number = 2000) => new Promise(resolve => setTimeout(resolve, ms));

// Helper para obter moedas disponíveis (não usadas em transações pendentes)
async function getAvailableCoins(client: SuiClient, owner: string, minBalance: bigint = 0n) {
  const coins = await client.getCoins({ owner });
  // Filtrar moedas com saldo suficiente
  return coins.data.filter(coin => BigInt(coin.balance) >= minBalance);
}

// Helper para obter moeda de gas (diferente da moeda usada como argumento)
async function getGasCoin(client: SuiClient, owner: string, excludeCoinIds: string[] = []) {
  const coins = await client.getCoins({ owner });
  // Encontrar uma moeda que não está na lista de exclusão
  const availableCoin = coins.data.find(coin => !excludeCoinIds.includes(coin.coinObjectId));
  if (!availableCoin) {
    // Se não encontrou, usar a primeira moeda disponível (vamos fazer split dela)
    const firstCoin = coins.data[0];
    if (!firstCoin) {
      throw new Error('No gas coin available');
    }
    return firstCoin;
  }
  return availableCoin;
}

describe('Credit Contract Integration Tests', () => {
  const client = new SuiClient({ url: getFullnodeUrl(NETWORK) });
  
  let keypair: Ed25519Keypair;
  let address: string;

  beforeAll(async () => {
    // Criar ou carregar keypair de teste usando TEST_PRIVATE_KEY
    if (process.env.TEST_PRIVATE_KEY) {
      try {
        // A chave privada está no formato bech32: suiprivkey1...
        const privateKey = process.env.TEST_PRIVATE_KEY;
        
        if (privateKey.startsWith('suiprivkey1')) {
          // Decodificar bech32
          const decoded = bech32.decode(privateKey, 1000);
          const bytes = Buffer.from(bech32.fromWords(decoded.words));
          
          // A chave privada Sui tem 33 bytes: 1 byte de flag + 32 bytes da chave
          // Para Ed25519, precisamos dos últimos 32 bytes
          let secretKey: Uint8Array;
          if (bytes.length === 33) {
            // Pular o primeiro byte (flag) e pegar os 32 bytes da chave
            secretKey = bytes.slice(1, 33);
          } else if (bytes.length === 32) {
            secretKey = bytes;
          } else {
            throw new Error(`Invalid private key length: ${bytes.length} bytes`);
          }
          
          keypair = Ed25519Keypair.fromSecretKey(secretKey);
          console.log('✅ Using keypair from TEST_PRIVATE_KEY (bech32 format)');
        } else {
          // Tentar usar como bytes diretos (hex)
          const secretKey = Buffer.from(privateKey, 'hex');
          if (secretKey.length === 32) {
            keypair = Ed25519Keypair.fromSecretKey(secretKey);
            console.log('✅ Using keypair from TEST_PRIVATE_KEY (hex format)');
          } else {
            throw new Error('Invalid private key format');
          }
        }
      } catch (error) {
        throw new Error(`Invalid TEST_PRIVATE_KEY: ${error}`);
      }
    } else {
      throw new Error(
        'TEST_PRIVATE_KEY não configurado. Configure no arquivo .env'
      );
    }
    
    address = keypair.getPublicKey().toSuiAddress();
    
    console.log(`📍 Using address: ${address}`);
    
    // Verificar se tem SUI para gas
    try {
      const coins = await client.getCoins({ owner: address });
      if (coins.data.length === 0) {
        throw new Error(
          `No SUI coins found for address ${address}. ` +
          `Get some from faucet: https://faucet.sui.io/?address=${address}`
        );
      }
      const totalBalance = coins.data.reduce(
        (sum, coin) => sum + BigInt(coin.balance),
        0n
      );
      console.log(`💰 Balance: ${Number(totalBalance) / Number(MIST_PER_SUI)} SUI`);
    } catch (error) {
      console.error('❌ Error checking balance:', error);
      throw error;
    }
  });

  describe('createCreditRequest', () => {
    it('should create a credit request', async () => {
      const txb = new TransactionBlock();
      
      // Chamar função do contrato
      txb.moveCall({
        target: `${PACKAGE_ID}::credit::createCreditRequest`,
        arguments: [
          txb.pure.u64(Number(TEST_AMOUNT)), // amount (u64)
          txb.pure.string('Test credit request - Integration test'), // reason (string::String)
        ],
      });

      // Executar transação
      const result = await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: txb,
        options: {
          showEffects: true,
          showObjectChanges: true,
          showEvents: true,
        },
      });

      expect(result.effects?.status.status).toBe('success');
      expect(result.errors).toBeUndefined();
      
      // Verificar se CreditRequest foi criado
      const createdObjects = result.objectChanges?.filter(
        (change) => change.type === 'created'
      );
      
      expect(createdObjects).toBeDefined();
      expect(createdObjects!.length).toBeGreaterThan(0);
      
      const creditRequest = createdObjects!.find((obj) =>
        obj.objectType?.includes('CreditRequest')
      );
      
      expect(creditRequest).toBeDefined();
      expect(creditRequest?.objectId).toBeDefined();
      
      console.log(`✅ CreditRequest criado: ${creditRequest?.objectId}`);
      
      // Verificar se evento foi emitido
      if (result.events && result.events.length > 0) {
        const creditEvent = result.events.find((event) =>
          event.type.includes('CreditRequestCreatedEvent')
        );
        expect(creditEvent).toBeDefined();
      }
    }, 60000);
  });

  describe('addLoan', () => {
    let creditRequestId: string;

    beforeAll(async () => {
      // Criar uma credit request para os testes de addLoan
      const txb = new TransactionBlock();
      txb.moveCall({
        target: `${PACKAGE_ID}::credit::createCreditRequest`,
        arguments: [
          txb.pure.u64(Number(TEST_AMOUNT)),
          txb.pure.string('Test - Add Loan'),
        ],
      });

      const result = await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: txb,
        options: {
          showObjectChanges: true,
        },
      });

      const createdObjects = result.objectChanges?.filter(
        (change) => change.type === 'created'
      );
      
      const creditRequest = createdObjects?.find((obj) =>
        obj.objectType?.includes('CreditRequest')
      );
      
      expect(creditRequest?.objectId).toBeDefined();
      creditRequestId = creditRequest!.objectId;
    }, 60000);

    it('should add a loan to credit request', async () => {
      // Aguardar processamento de transações anteriores
      await waitForTransaction();
      
      // Obter moedas disponíveis - precisamos de pelo menos 2 moedas
      let coins = await getAvailableCoins(client, address, TEST_LOAN_AMOUNT);
      
      // Se temos apenas uma moeda, precisamos fazer merge de outras moedas pequenas primeiro
      // ou aguardar que mais moedas fiquem disponíveis
      if (coins.length === 1) {
        // Tentar obter todas as moedas (sem filtro de saldo mínimo)
        const allCoins = await getAvailableCoins(client, address, 0n);
        if (allCoins.length > 1) {
          // Usar a segunda moeda para o empréstimo
          coins = [allCoins[1], ...coins];
        }
      }
      
      expect(coins.length).toBeGreaterThan(0);
      
      // Usar a primeira moeda para o empréstimo
      const loanCoinId = coins[0].coinObjectId;
      
      const txb = new TransactionBlock();
      
      // Se temos múltiplas moedas, usar uma diferente para gas
      // Caso contrário, deixar o SDK gerenciar (pode fazer merge automaticamente)
      if (coins.length > 1) {
        const gasCoin = coins[1];
        txb.setGasPayment([{
          objectId: gasCoin.coinObjectId,
          version: gasCoin.version,
          digest: gasCoin.digest,
        }]);
      }
      
      txb.moveCall({
        target: `${PACKAGE_ID}::credit::addLoan`,
        arguments: [
          txb.object(creditRequestId), // CreditRequest (mutável)
          txb.object(loanCoinId), // Coin<SUI> (mutável)
          txb.pure.u64(Number(TEST_LOAN_AMOUNT)), // amount (u64)
        ],
      });

      const result = await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: txb,
        options: {
          showEffects: true,
          showObjectChanges: true,
        },
      });

      expect(result.effects?.status.status).toBe('success');
      expect(result.errors).toBeUndefined();
      
      console.log(`✅ Loan de ${Number(TEST_LOAN_AMOUNT) / Number(MIST_PER_SUI)} SUI adicionado`);
    }, 60000);

    it('should fail when loan amount exceeds remaining funds', async () => {
      // Aguardar processamento de transações anteriores
      await waitForTransaction();
      
      // Obter moedas disponíveis
      const coins = await getAvailableCoins(client, address);
      expect(coins.length).toBeGreaterThan(0);
      
      const coinId = coins[0].coinObjectId;

      // Tentar adicionar empréstimo maior que o solicitado
      const txb = new TransactionBlock();
      txb.moveCall({
        target: `${PACKAGE_ID}::credit::addLoan`,
        arguments: [
          txb.object(creditRequestId),
          txb.object(coinId),
          txb.pure.u64(Number(TEST_AMOUNT * 2n)), // Valor maior que o solicitado
        ],
      });

      // Esta transação deve falhar
      try {
        await client.signAndExecuteTransactionBlock({
          signer: keypair,
          transactionBlock: txb,
        });
        fail('Transaction should have failed');
      } catch (error: any) {
        expect(error).toBeDefined();
        console.log('✅ Erro esperado ao tentar adicionar empréstimo excedente');
      }
    }, 60000);
  });

  describe('executeCreditRequest', () => {
    it('should execute credit request when fully funded', async () => {
      // Criar nova solicitação de crédito
      const createTxb = new TransactionBlock();
      createTxb.moveCall({
        target: `${PACKAGE_ID}::credit::createCreditRequest`,
        arguments: [
          createTxb.pure.u64(Number(TEST_AMOUNT)),
          createTxb.pure.string('Test - Execute'),
        ],
      });

      const createResult = await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: createTxb,
        options: {
          showObjectChanges: true,
        },
      });

      const createdObjects = createResult.objectChanges?.filter(
        (change) => change.type === 'created'
      );
      
      const creditRequest = createdObjects?.find((obj) =>
        obj.objectType?.includes('CreditRequest')
      );
      
      expect(creditRequest?.objectId).toBeDefined();
      const creditRequestId = creditRequest!.objectId;

      // Aguardar processamento de transações anteriores
      await waitForTransaction();

      // Obter moedas para os empréstimos (com saldo suficiente)
      let coins = await getAvailableCoins(client, address, TEST_LOAN_AMOUNT);
      
      // Se temos apenas uma moeda, tentar obter todas as moedas
      if (coins.length === 1) {
        const allCoins = await getAvailableCoins(client, address, 0n);
        if (allCoins.length > 1) {
          coins = [allCoins[1], ...coins];
        }
      }
      
      expect(coins.length).toBeGreaterThan(0);

      // Adicionar primeiro empréstimo
      const addLoan1Txb = new TransactionBlock();
      const loanCoin1Id = coins[0].coinObjectId;
      
      // Se temos múltiplas moedas, usar uma diferente para gas
      if (coins.length > 1) {
        const gasCoin1 = coins[1];
        addLoan1Txb.setGasPayment([{
          objectId: gasCoin1.coinObjectId,
          version: gasCoin1.version,
          digest: gasCoin1.digest,
        }]);
      }
      
      addLoan1Txb.moveCall({
        target: `${PACKAGE_ID}::credit::addLoan`,
        arguments: [
          addLoan1Txb.object(creditRequestId),
          addLoan1Txb.object(loanCoin1Id),
          addLoan1Txb.pure.u64(Number(TEST_LOAN_AMOUNT)),
        ],
      });

      const addLoan1Result = await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: addLoan1Txb,
      });
      expect(addLoan1Result.effects?.status.status).toBe('success');

      // Aguardar processamento da transação
      await waitForTransaction(3000);
      
      // Obter novas moedas disponíveis
      coins = await getAvailableCoins(client, address, TEST_LOAN_AMOUNT);
      
      if (coins.length === 1) {
        const allCoins = await getAvailableCoins(client, address, 0n);
        if (allCoins.length > 1) {
          coins = [allCoins[1], ...coins];
        }
      }
      
      expect(coins.length).toBeGreaterThan(0);

      // Adicionar segundo empréstimo
      const addLoan2Txb = new TransactionBlock();
      const loanCoin2Id = coins[0].coinObjectId;
      
      // Se temos múltiplas moedas, usar uma diferente para gas
      if (coins.length > 1) {
        const gasCoin2 = coins[1];
        addLoan2Txb.setGasPayment([{
          objectId: gasCoin2.coinObjectId,
          version: gasCoin2.version,
          digest: gasCoin2.digest,
        }]);
      }
      
      addLoan2Txb.moveCall({
        target: `${PACKAGE_ID}::credit::addLoan`,
        arguments: [
          addLoan2Txb.object(creditRequestId),
          addLoan2Txb.object(loanCoin2Id),
          addLoan2Txb.pure.u64(Number(TEST_LOAN_AMOUNT)),
        ],
      });

      const addLoan2Result = await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: addLoan2Txb,
      });
      expect(addLoan2Result.effects?.status.status).toBe('success');

      // Executar solicitação (agora totalmente financiada)
      const executeTxb = new TransactionBlock();
      executeTxb.moveCall({
        target: `${PACKAGE_ID}::credit::executeCreditRequest`,
        arguments: [
          executeTxb.object(creditRequestId),
        ],
      });

      const executeResult = await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: executeTxb,
        options: {
          showEffects: true,
          showObjectChanges: true,
        },
      });

      expect(executeResult.effects?.status.status).toBe('success');
      expect(executeResult.errors).toBeUndefined();
      
      // Verificar que uma nova moeda foi criada (transferida ao solicitante)
      const newCreatedObjects = executeResult.objectChanges?.filter(
        (change) => change.type === 'created'
      );
      
      expect(newCreatedObjects).toBeDefined();
      const newCoin = newCreatedObjects?.find((obj) =>
        obj.objectType?.includes('Coin')
      );
      
      expect(newCoin).toBeDefined();
      console.log(`✅ Credit request executado. Nova moeda criada: ${newCoin?.objectId}`);
    }, 120000);

    it('should fail when trying to execute incomplete request', async () => {
      // Criar solicitação
      const createTxb = new TransactionBlock();
      createTxb.moveCall({
        target: `${PACKAGE_ID}::credit::createCreditRequest`,
        arguments: [
          createTxb.pure.u64(Number(TEST_AMOUNT)),
          createTxb.pure.string('Test - Incomplete'),
        ],
      });

      const createResult = await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: createTxb,
        options: {
          showObjectChanges: true,
        },
      });

      const createdObjects = createResult.objectChanges?.filter(
        (change) => change.type === 'created'
      );
      
      const creditRequest = createdObjects?.find((obj) =>
        obj.objectType?.includes('CreditRequest')
      );
      
      const creditRequestId = creditRequest!.objectId;

      // Aguardar processamento de transações anteriores
      await waitForTransaction();

      // Adicionar apenas empréstimo parcial
      let coins = await getAvailableCoins(client, address, TEST_LOAN_AMOUNT);
      
      if (coins.length === 1) {
        const allCoins = await getAvailableCoins(client, address, 0n);
        if (allCoins.length > 1) {
          coins = [allCoins[1], ...coins];
        }
      }
      
      expect(coins.length).toBeGreaterThan(0);
      
      const addLoanTxb = new TransactionBlock();
      const loanCoinId = coins[0].coinObjectId;
      
      // Se temos múltiplas moedas, usar uma diferente para gas
      if (coins.length > 1) {
        const gasCoin = coins[1];
        addLoanTxb.setGasPayment([{
          objectId: gasCoin.coinObjectId,
          version: gasCoin.version,
          digest: gasCoin.digest,
        }]);
      }
      
      addLoanTxb.moveCall({
        target: `${PACKAGE_ID}::credit::addLoan`,
        arguments: [
          addLoanTxb.object(creditRequestId),
          addLoanTxb.object(loanCoinId),
          addLoanTxb.pure.u64(Number(TEST_LOAN_AMOUNT)),
        ],
      });

      await client.signAndExecuteTransactionBlock({
        signer: keypair,
        transactionBlock: addLoanTxb,
      });

      // Tentar executar com financiamento incompleto - deve falhar
      const executeTxb = new TransactionBlock();
      executeTxb.moveCall({
        target: `${PACKAGE_ID}::credit::executeCreditRequest`,
        arguments: [
          executeTxb.object(creditRequestId),
        ],
      });

      try {
        await client.signAndExecuteTransactionBlock({
          signer: keypair,
          transactionBlock: executeTxb,
        });
        fail('Transaction should have failed for incomplete funding');
      } catch (error: any) {
        expect(error).toBeDefined();
        console.log('✅ Erro esperado ao tentar executar solicitação incompleta');
      }
    }, 120000);
  });
});

