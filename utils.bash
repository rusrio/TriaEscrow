# Secuenciador (último ID+1)
cast call $CONTRACT "orderIdSequencer()(uint256)" --rpc-url $RPC

# Fee de protocolo (bps)
cast call $CONTRACT "protocolFeeBps()(uint96)" --rpc-url $RPC

# Dueño
cast call $CONTRACT "owner()(address)" --rpc-url $RPC

# Mapping escrows por ID
ORDER_ID=2
cast call $CONTRACT "escrows(uint256)((uint256,address,address,uint8,uint32,uint8,uint256,address,(address,uint256),uint256,uint256))" $ORDER_ID --rpc-url $RPC

# Habilitar un ERC20 o colección ERC721
ASSET=$TOKEN   # o $NFT
cast send $CONTRACT "setAssetWhitelist(address,bool)" $ASSET true \
  --rpc-url $RPC --from $SENDER --private-key $PK

AMOUNT=10000000000000000  # 0.01 ETH en wei
cast send $CONTRACT "createNativeEscrow(address,uint256)" $RECIPIENT $AMOUNT \
  --value $AMOUNT --rpc-url $RPC --from $SENDER --private-key $PK

# Crear escrow ERC20
# approve(contract, amount) en el token ERC20
cast send $TOKEN "approve(address,uint256)" $CONTRACT 100000000000000000000 \
  --rpc-url $RPC --from $SENDER --private-key $PK

# Crear el escrow (requiere que el token esté whitelisted)
cast send $CONTRACT "createERC20Escrow(address,uint256,address)" $RECIPIENT 1000000000000000000 $TOKEN \
  --rpc-url $RPC --from $SENDER --private-key $PK


forge script script/DeployPrismaEscrow.s.sol   --rpc-url http://127.0.0.1:8545   --broadcast   --private-key 0x2a871d0798f97d79848a013d4936a73bf4cc922c825d33c1cf7073dff6d409c6   --sender 0xa0Ee7A142d267C1f36714E4a8F75612F20a79720

