// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {IERC20} from "../lib/openzeppelin-contracts/contracts/token/ERC20/IERC20.sol";
import {ERC20} from "../lib/openzeppelin-contracts/contracts/token/ERC20/ERC20.sol";
import {SafeERC20} from "../lib/openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC721} from "../lib/openzeppelin-contracts/contracts/token/ERC721/IERC721.sol";
import {ReentrancyGuard} from "../lib/openzeppelin-contracts/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "../lib/openzeppelin-contracts/contracts/access/Ownable.sol";

contract TriaEscrow is ReentrancyGuard, Ownable {
    /*//////////////////////////////////////////////////////////////
                                 ERRORS
    //////////////////////////////////////////////////////////////*/
    error TriaEscrow_AssetTypeNotSupported();
    error TriaEscrow_InvalidRecipient();
    error TriaEscrow_AmountNotCorrect();
    error TriaEscrow_PaidStatusRequired();
    error TriaEscrow_NotOwner();
    error TriaEscrow_NotSender();
    error TriaEscrow_NotRecipient();
    error TriaEscrow_StatusMustBeCreated();
    error TriaEscrow_StatusMustBeAppeal();
    error TriaEscrow_AssetNotWhitelisted();

    using SafeERC20 for IERC20;
    using SafeERC20 for ERC20;

    mapping(uint256 orderId => Escrow) public escrows;
    mapping(address assetContract => bool) public whitelistedAsset;
    uint256 public orderIdSequencer;
    uint96 public protocolFeeBps;

    enum AssetType {
        NATIVE,   // 0
        ERC20,   // 1
        ERC721  // 2

    }

    enum EscrowStatus {
        CREATED, // Escrow created and assets held by contract   // 0
        FIAT_PAID, // Fiat payment confirmed by recipient       // 1
        APPEAL, // Dispute raised by either party              // 2
        REFUNDED, // Assets refunded to sender                // 3
        CANCELLED, // Escrow cancelled by sender             // 4
        RELEASED // Assets released to recipient            // 5
    }

    struct NFTData {
        address contractAddress;
        uint256 tokenId;
    }

    struct Escrow {
        uint256 orderId;
        address payable sender;
        address payable recipient;
        AssetType assetType;
        uint32 creationTime;
        EscrowStatus status;
        uint256 amount; // '0' for ERC721
        address currency; // '0x' for ERC721 and NATIVE
        NFTData nftData; // 'Empty' for ERC20 and NATIVE
        uint256 recipientFee;
        uint256 senderFee;
    }

    /*//////////////////////////////////////////////////////////////
                                 EVENTS
    //////////////////////////////////////////////////////////////*/
    event EscrowStatusChange(uint256 indexed orderId, uint8 indexed status, uint256 timeStamp);
    event EscrowAssetWhitelisted(address asset, bool status, uint256 timeStamp);

    /*//////////////////////////////////////////////////////////////
                               MODIFIERS
    //////////////////////////////////////////////////////////////*/
    modifier onlySender(uint256 orderId) {
        if (msg.sender != escrows[orderId].sender) {
            revert TriaEscrow_NotSender();
        }
        _;
    }

    modifier onlyRecipient(uint256 orderId) {
        if (msg.sender != escrows[orderId].recipient) {
            revert TriaEscrow_NotRecipient();
        }
        _;
    }

    constructor() Ownable(msg.sender) {
        orderIdSequencer = 1;
        protocolFeeBps = 50; // 0.5%
    }

    /*//////////////////////////////////////////////////////////////
                           EXTERNAL FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /// @notice Creates an escrow funded with native currency (ETH, BNB, POL etc...) and locks the funds in the contract.
    /// @param _recipient The beneficiary address that will receive the funds when the escrow is released.
    /// @param _amount Amount of ETH in wei to deposit; must equal msg.value.
    function createNativeEscrow(address payable _recipient, uint256 _amount) external payable nonReentrant {
        require(msg.value == _amount, TriaEscrow_AmountNotCorrect());
        uint256 orderId = _createBasicEscrowData(_recipient, AssetType.NATIVE);
        Escrow storage e = escrows[orderId];
        e.amount = msg.value;
        emit EscrowStatusChange(orderId, uint8(EscrowStatus.CREATED), block.timestamp);
    }

    /// @notice Creates an escrow funded with an ERC20 token and locks the tokens in the contract.
    /// @dev The caller must approve this contract to pull _amount tokens beforehand; status starts as CREATED.
    /// @dev Fees are computed and stored at creation; actual payouts occur on release/refund/cancel.
    /// @param _recipient The beneficiary address that will receive tokens upon release.
    /// @param _amount Token amount in the token’s minimal units to transfer from the sender to this contract.
    /// @param _currency The ERC20 token address to be escrowed.
    function createERC20Escrow(address payable _recipient, uint256 _amount, address _currency) external payable nonReentrant {
        require(whitelistedAsset[_currency] == true, TriaEscrow_AssetNotWhitelisted());
        uint256 orderId = _createBasicEscrowData(_recipient, AssetType.ERC20);
        Escrow storage e = escrows[orderId];
        e.amount = _amount;
        e.currency = _currency;
        e.recipientFee = _calculateFee(e.assetType, e.amount);
        e.senderFee = _calculateFee(e.assetType, e.amount);
        ERC20(_currency).safeTransferFrom(msg.sender, address(this), _amount + e.senderFee);
        emit EscrowStatusChange(orderId, uint8(EscrowStatus.CREATED), block.timestamp);
    }

    /// @notice Creates an escrow for an ERC721 NFT and transfers custody of the token to the contract.
    /// @dev Caller must own the tokenId and approve this contract, status starts as CREATED.
    /// @dev Fees are recorded; royalties (EIP-2981) can be applied at release if a price is set in amount.
    /// @param _recipient The beneficiary address intended to receive the NFT or payment at release.
    /// @param nftData The NFT descriptor (collection address and tokenId) to be transferred into escrow.
    function createERC721Escrow(address payable _recipient, NFTData memory nftData) external payable nonReentrant {
        require(whitelistedAsset[nftData.contractAddress] == true, TriaEscrow_AssetNotWhitelisted());
        uint256 orderId = _createBasicEscrowData(_recipient, AssetType.ERC721);
        Escrow storage e = escrows[orderId];
        e.nftData = nftData;
        e.recipientFee = _calculateFee(e.assetType, e.amount);
        e.senderFee = _calculateFee(e.assetType, e.amount);
        IERC721(nftData.contractAddress).transferFrom(msg.sender, address(this), nftData.tokenId);
        emit EscrowStatusChange(orderId, uint8(EscrowStatus.CREATED), block.timestamp);
    }

    /// @notice Marks an existing escrow as “fiat paid” to signal off-chain settlement confirmation.
    /// @dev Only the designated recipient can mark as paid; escrow must be in CREATED state.
    /// @param orderId The escrow identifier to update.
    function markEscrowAsPaid(uint256 orderId) external onlyRecipient(orderId) {
        require(escrows[orderId].status == EscrowStatus.CREATED, TriaEscrow_StatusMustBeCreated());
        _setEscrowStatus(orderId, EscrowStatus.FIAT_PAID);
        emit EscrowStatusChange(orderId, uint8(EscrowStatus.FIAT_PAID), block.timestamp);
    }

    /// @notice Releases the escrow to the recipient after fiat payment has been confirmed.
    /// @dev Only the original sender can trigger the release; escrow must be in FIAT_PAID state.
    /// @dev Transfers the underlying asset and protocol fees according to escrow type and configuration.
    /// @param orderId The escrow identifier to release.
    function releaseEscrow(uint256 orderId) external onlySender(orderId) nonReentrant {
        require(escrows[orderId].status == EscrowStatus.FIAT_PAID, TriaEscrow_PaidStatusRequired());
        _setEscrowStatus(orderId, EscrowStatus.RELEASED);
        _transferHandler(orderId, escrows[orderId].recipient);
        emit EscrowStatusChange(orderId, uint8(EscrowStatus.RELEASED), block.timestamp);
    }

    function appealEscrow(uint256 orderId) external {
        require(
            msg.sender == escrows[orderId].sender || msg.sender == escrows[orderId].recipient, TriaEscrow_NotOwner()
        );
        require(
            escrows[orderId].status == EscrowStatus.FIAT_PAID || escrows[orderId].status == EscrowStatus.CREATED,
            "Escrow must be in FIAT_PAID or CREATED status"
        );
        _setEscrowStatus(orderId, EscrowStatus.APPEAL);
        emit EscrowStatusChange(orderId, uint8(EscrowStatus.APPEAL), block.timestamp);
    }

    function refundEscrow(uint256 orderId) external onlyOwner nonReentrant {
        require(escrows[orderId].status == EscrowStatus.APPEAL, TriaEscrow_StatusMustBeAppeal());
        _setEscrowStatus(orderId, EscrowStatus.REFUNDED);
        _transferHandler(orderId, escrows[orderId].sender);
        emit EscrowStatusChange(orderId, uint8(EscrowStatus.REFUNDED), block.timestamp);
    }

    function cancelEscrow(uint256 orderId) external onlySender(orderId) nonReentrant {
        require(escrows[orderId].status == EscrowStatus.CREATED, TriaEscrow_StatusMustBeCreated());
        _setEscrowStatus(orderId, EscrowStatus.CANCELLED);
        _transferHandler(orderId, escrows[orderId].sender);
        emit EscrowStatusChange(orderId, uint8(EscrowStatus.CANCELLED), block.timestamp);
    }

    function setAssetWhitelist(address assetContract, bool status) external onlyOwner {
        whitelistedAsset[assetContract] = status;
        emit EscrowAssetWhitelisted(assetContract, status, block.timestamp);
    }

    /*//////////////////////////////////////////////////////////////
                           INTERNAL FUNCTIONS
    //////////////////////////////////////////////////////////////*/
    function _createBasicEscrowData(address payable _recipient, AssetType _assetType) internal returns (uint256) {
        require(_recipient != address(0) && _recipient != address(this), TriaEscrow_InvalidRecipient());
        uint256 orderId = orderIdSequencer++;
        Escrow storage e = escrows[orderId];
        e.orderId = orderId;
        e.sender = payable(msg.sender);
        e.recipient = _recipient;
        e.assetType = _assetType;
        e.creationTime = uint32(block.timestamp);
        e.status = EscrowStatus.CREATED;
        return orderId;
    }

    function _transferHandler(uint256 orderId, address to) internal {
        Escrow storage e = escrows[orderId];
        if (e.assetType == AssetType.NATIVE) {
            address(this).call{value: e.amount + e.senderFee};
        } else if (e.assetType == AssetType.ERC20) {
            ERC20(e.currency).safeTransferFrom(address(this), to, e.amount + e.senderFee);
        } else if (e.assetType == AssetType.ERC721) {
            IERC721(e.nftData.contractAddress).safeTransferFrom(address(this), to, e.nftData.tokenId);
        } else {
            revert TriaEscrow_AssetTypeNotSupported();
        }
    }

    function _setEscrowStatus(uint256 orderId, EscrowStatus _status) internal {
        escrows[orderId].status = _status;
    }

    function _calculateFee(AssetType assetType, uint256 amount) internal view returns (uint256 fee) {

        if (assetType == AssetType.NATIVE || assetType == AssetType.ERC20) {
            // 0.5% fee
            fee = (amount * protocolFeeBps + 9_999) / 10000;
        } else if (assetType == AssetType.ERC721) {
            // 0 fee for ERC721
            return fee;
        } else {
            revert TriaEscrow_AssetTypeNotSupported();
        }
    }
}
