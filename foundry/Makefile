
FORGE          ?= forge
RPC_URL        ?= http://127.0.0.1:8545
SCRIPT         ?= script/DeployTriaEscrow.s.sol
ACCOUNT        ?=
PRIVATE_KEY    ?=
FORGE_FLAGS    ?=
PK_DEPLOY	   ?= 0x2a871d0798f97d79848a013d4936a73bf4cc922c825d33c1cf7073dff6d409c6
ADDRESS_DEPLOY ?= 0xa0Ee7A142d267C1f36714E4a8F75612F20a79720

SIGNER_FLAG := $(if $(ACCOUNT),--account $(ACCOUNT),$(if $(PRIVATE_KEY),--private-key $(PRIVATE_KEY),))

.PHONY: deploy-local
deploy-local:
	@echo "Starting anvil";
	@anvil > /dev/null 2>&1 & echo $$! > .anvil.pid;
	@echo "Anvil running (PID: $$(cat .anvil.pid))"
	@sleep 2;
	@echo "Deploying Escrow contract"
	@$(FORGE) script $(SCRIPT) --rpc-url $(RPC_URL) --broadcast $(SIGNER_FLAG) $(FORGE_FLAGS) --private-key $(PK_DEPLOY) --sender $(ADDRESS_DEPLOY) 
	@echo "Deployment succesful"