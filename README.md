# TriaEscrow
## TriaEscrow is a decentralized application (DApp) that facilitates secure, trustless transactions between two parties.

The protocol acts as an impartial automated intermediary. It holds funds in a smart contract until the buyer confirms the receipt of goods or services, ensuring that the seller is paid only when the terms of the agreement are met.

# System Overview
The application is divided into two main components:

Smart Contracts: Solidity contracts ensuring the secure locking and release of assets.

Frontend: A web interface allowing users to interact with the escrow protocol easily.

# Smart Contract Logic
The core logic revolves around a state machine that tracks the status of a transaction (Created, Locked, Release, or Refunded). The contract ensures that funds cannot be moved unless specific conditions—digitally signed by the involved parties—are met.

# Escrow Flow
The following diagram illustrates the lifecycle of a standard transaction within the smart contract.

```mermaid
graph TD
    subgraph Creation_Payment [Creation & Payment]
        A[1. Buyer: create*Escrow] --> B{Asset Type?};
        B -- NATIVE / ERC20 --> C[Contract: Locks Amount + Fee];
        B -- ERC721 --> C;
        C --> D(State: CREATED);
        D --> E[2. Seller: markEscrowAsPaid];
        E --> F(State: FIAT_PAID);
    end

    subgraph Settlement [Settlement]
        F --> G{Status: FIAT_PAID?};
        G -- Yes --> H[3. Buyer: releaseEscrow];
        H --> I(State: RELEASED);
        I --> J[Contract: Transfer Asset to Seller];
    end

    subgraph Dispute_Cancellation [Dispute & Cancellation]
        D --> L[4a. Buyer: cancelEscrow];
        L --> M(State: CANCELLED);
        M --> N[Contract: Refund Buyer];

        F --> O[4b. Buyer OR Seller: appealEscrow];
        D --> O;
        O --> P(State: APPEAL);
        P --> Q[5. Owner: refundEscrow];
        Q --> R(State: REFUNDED);
        R --> S[Contract: Refund Buyer];
    end
    
    style D fill:#e1f5fe,stroke:#01579b,stroke-width:2px
    style F fill:#fff9c4,stroke:#fbc02d,stroke-width:2px
    style I fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px
    style M fill:#ffebee,stroke:#c62828,stroke-width:2px
    style P fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
    style R fill:#ffebee,stroke:#c62828,stroke-width:2px
