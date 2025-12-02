#[test_only]
module defi::test_credit {
    use std::string;
    use sui::test_scenario;
    use sui::coin;
    use sui::sui::SUI;
    use defi::credit::{Self, CreditRequest};

    const ADMIN: address = @0xAD;
    const LENDER1: address = @0x1;

    /// Testa criação básica de solicitação de crédito
    #[test]
    fun test_create_credit_request() {
        let scenario_val = test_scenario::begin(ADMIN);
        let scenario = &mut scenario_val;
        
        // Criar solicitação de crédito
        let reason = string::utf8(b"Test credit request");
        credit::createCreditRequest(1000000000, reason, test_scenario::ctx(scenario));
        
        // Verificar que foi criada corretamente
        test_scenario::next_tx(scenario, ADMIN);
        let request = test_scenario::take_from_sender<CreditRequest>(scenario);
        
        assert!(credit::get_amount(&request) == 1000000000, 0);
        let reason = credit::get_reason(&request);
        let reason_bytes = string::as_bytes(&reason);
        let expected_bytes = b"Test credit request";
        assert!(*reason_bytes == expected_bytes, 1);
        assert!(credit::get_loans_count(&request) == 0, 2);
        
        test_scenario::return_to_sender(scenario, request);
        test_scenario::end(scenario_val);
    }

    /// Testa cálculo de fundos faltantes em solicitação vazia
    #[test]
    fun test_get_missing_founds_empty() {
        let scenario_val = test_scenario::begin(ADMIN);
        let scenario = &mut scenario_val;
        
        // Criar solicitação de crédito
        let reason = string::utf8(b"Test credit request");
        credit::createCreditRequest(1000000000, reason, test_scenario::ctx(scenario));
        
        test_scenario::next_tx(scenario, ADMIN);
        let request = test_scenario::take_from_sender<CreditRequest>(scenario);
        
        // Testar com empréstimos vazios - deve retornar valor total
        let missing = credit::getMissingFounds(&request);
        assert!(missing == 1000000000, 0);
        
        test_scenario::return_to_sender(scenario, request);
        test_scenario::end(scenario_val);
    }

    /// Testa erro ao tentar adicionar empréstimo maior que o solicitado
    #[test]
    #[expected_failure(abort_code = 0)]
    fun test_add_loan_exceeds_remaining() {
        let scenario_val = test_scenario::begin(ADMIN);
        let scenario = &mut scenario_val;
        
        // Criar solicitação de crédito para 1 SUI
        let reason = string::utf8(b"Test credit request");
        credit::createCreditRequest(1000000000, reason, test_scenario::ctx(scenario));
        
        test_scenario::next_tx(scenario, ADMIN);
        let request = test_scenario::take_from_sender<CreditRequest>(scenario);
        let request_mut = &mut request;
        
        // Tentar adicionar empréstimo maior que o solicitado
        test_scenario::next_tx(scenario, LENDER1);
        let coin = coin::mint_for_testing<SUI>(2000000000, test_scenario::ctx(scenario));
        let coin_mut = &mut coin;
        
        // Deve falhar porque amount > remaining
        credit::addLoan(request_mut, coin_mut, 2000000000, test_scenario::ctx(scenario));
        
        test_scenario::return_to_sender(scenario, request);
        test_scenario::return_to_sender(scenario, coin);
        test_scenario::end(scenario_val);
    }

    /// Testa erro ao tentar adicionar empréstimo com moeda insuficiente
    #[test]
    #[expected_failure(abort_code = 0)]
    fun test_add_loan_insufficient_coin() {
        let scenario_val = test_scenario::begin(ADMIN);
        let scenario = &mut scenario_val;
        
        // Criar solicitação de crédito
        let reason = string::utf8(b"Test credit request");
        credit::createCreditRequest(1000000000, reason, test_scenario::ctx(scenario));
        
        test_scenario::next_tx(scenario, ADMIN);
        let request = test_scenario::take_from_sender<CreditRequest>(scenario);
        let request_mut = &mut request;
        
        // Tentar adicionar empréstimo com moeda insuficiente
        test_scenario::next_tx(scenario, LENDER1);
        let coin = coin::mint_for_testing<SUI>(100000000, test_scenario::ctx(scenario));
        let coin_mut = &mut coin;
        
        // Deve falhar porque coin value < amount
        credit::addLoan(request_mut, coin_mut, 500000000, test_scenario::ctx(scenario));
        
        test_scenario::return_to_sender(scenario, request);
        test_scenario::return_to_sender(scenario, coin);
        test_scenario::end(scenario_val);
    }

    /// Testa erro ao tentar executar solicitação incompleta
    #[test]
    #[expected_failure(abort_code = 1)]
    fun test_execute_credit_request_incomplete() {
        let scenario_val = test_scenario::begin(ADMIN);
        let scenario = &mut scenario_val;
        
        // Criar solicitação de crédito
        let reason = string::utf8(b"Test credit request");
        credit::createCreditRequest(1000000000, reason, test_scenario::ctx(scenario));
        
        test_scenario::next_tx(scenario, ADMIN);
        let request = test_scenario::take_from_sender<CreditRequest>(scenario);
        let request_mut = &mut request;
        
        // Adicionar apenas empréstimo parcial
        test_scenario::next_tx(scenario, LENDER1);
        let coin = coin::mint_for_testing<SUI>(500000000, test_scenario::ctx(scenario));
        let coin_mut = &mut coin;
        credit::addLoan(request_mut, coin_mut, 500000000, test_scenario::ctx(scenario));
        
        // Tentar executar com financiamento incompleto - deve falhar
        test_scenario::next_tx(scenario, ADMIN);
        credit::executeCreditRequest(request_mut, test_scenario::ctx(scenario));
        
        test_scenario::return_to_sender(scenario, request);
        test_scenario::return_to_sender(scenario, coin);
        test_scenario::end(scenario_val);
    }
}
