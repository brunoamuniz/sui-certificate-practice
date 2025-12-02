module defi::credit {
    use std::string;
    use std::vector;
    use sui::object::{UID, ID};
    use sui::tx_context::{Self, TxContext};
    use sui::balance::{Self, Balance};
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::transfer;
    use sui::event;

    struct CreditRequest has key, store {
        id: UID,
        amount: u64,
        reason: string::String,
        loans: vector<Loan>
    }

    struct Loan has key, store {
        id: UID,
        balance: Balance<SUI>
    }

     struct CreditRequestCreatedEvent has copy, drop {
        request_id: ID,
        requester: address,
        amount: u64
    }

    public entry fun createCreditRequest(amount: u64, reason: string::String, ctx: &mut TxContext) {
        let request = CreditRequest {
            id: sui::object::new(ctx),
            amount,
            reason,
            loans: vector::empty<Loan>()
        };

        // TODO: Emit event after transfer
        event::emit(CreditRequestCreatedEvent {
            request_id: sui::object::uid_to_inner(&request.id),
            requester: tx_context::sender(ctx),
            amount
        });

        transfer::public_transfer(request, tx_context::sender(ctx));        
    }

    public entry fun addLoan(application: &mut CreditRequest, _coin: &mut Coin<SUI>, amount: u64, ctx: &mut TxContext) {
        let remain: u64 = getMissingFounds(application);

        assert!(coin::value(_coin) >= amount, 0);
        assert!(amount <= remain, 0);

        let loanCoin = coin::split(_coin, amount, ctx);

        let balance = coin::into_balance(loanCoin);

        let loan = Loan {
            id: sui::object::new(ctx),
            balance
        };

        vector::push_back(&mut application.loans, loan);
    }

    public entry fun executeCreditRequest(application: &mut CreditRequest, ctx: &mut TxContext) {
        assert!(getMissingFounds(application) == 0, 1);

        let app_length = vector::length(&application.loans);
        let index: u64 = 0;
        let creditBalance: Balance<SUI> = balance::zero();

        while(index < app_length) {
            let loan = vector::borrow_mut(&mut application.loans, index);
            let loanBalance = balance::withdraw_all(&mut loan.balance);
            balance::join(&mut creditBalance, loanBalance);
            index = index + 1;
        };

        transfer::public_transfer(coin::from_balance(creditBalance, ctx), tx_context::sender(ctx));

        // TODO: Freezing the credit object after it has been anchored
    }

    #[test_only]
    public fun getMissingFounds(application: &CreditRequest): u64 {
        let collected: u64 = 0;
        let app_length = vector::length(&application.loans);
        let index: u64 = 0;

        while(index < app_length) {
            let loan = vector::borrow(&application.loans, index);
            collected = collected + balance::value(&loan.balance);
            index = index + 1;
        };

        let missingFounds = application.amount - collected;

        return missingFounds
    }

    #[test_only]
    public fun get_loan_balance(loan: &Loan): u64 {
        balance::value(&loan.balance)
    }

    #[test_only]
    public fun get_loans_count(request: &CreditRequest): u64 {
        vector::length(&request.loans)
    }

    #[test_only]
    public fun get_loan_at(request: &CreditRequest, index: u64): &Loan {
        vector::borrow(&request.loans, index)
    }

    #[test_only]
    public fun get_amount(request: &CreditRequest): u64 {
        request.amount
    }

    #[test_only]
    public fun get_reason(request: &CreditRequest): string::String {
        request.reason
    }
}
