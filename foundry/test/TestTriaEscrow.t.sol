// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {TriaEscrow} from "../src/TriaEscrow.sol";
import {ERC20Mock} from "@openzeppelin/contracts/mocks/token/ERC20Mock.sol";
import {ERC721Mock} from "foundry/test/mocks/ERC721Mock.sol";

contract TriaEscrowTest is Test {
    TriaEscrow public escrow;
    ERC20Mock public token;
    ERC721Mock public nft;

    address public owner;
    address public sender;
    address public recipient;

    uint256 constant INITIAL_BALANCE = 100 ether;
    uint256 constant ESCROW_AMOUNT = 10 ether;
    uint256 constant TOKEN_AMOUNT = 1000 * 10**18;
    uint256 constant NFT_TOKEN_ID = 1;

    event EscrowStatusChange(uint256 indexed orderId, uint8 indexed status, uint256 timeStamp);
    event EscrowAssetWhitelisted(address asset, bool status, uint256 timeStamp);

    function setUp() public {
        owner = address(this);
        sender = makeAddr("sender");
        recipient = makeAddr("recipient");

        // Deploy contracts
        escrow = new TriaEscrow();
        token = new ERC20Mock();
        nft = new ERC721Mock("TestNFT", "TNFT");

        // Fund accounts
        vm.deal(sender, INITIAL_BALANCE);
        vm.deal(recipient, INITIAL_BALANCE);

        // Mint tokens to sender
        token.mint(sender, TOKEN_AMOUNT);

        // Mint NFT to sender
        nft.mint(sender, NFT_TOKEN_ID);

        // Whitelist assets
        escrow.setAssetWhitelist(address(token), true);
        escrow.setAssetWhitelist(address(nft), true);
    }

    /*//////////////////////////////////////////////////////////////
                        NATIVE ESCROW TESTS
    //////////////////////////////////////////////////////////////*/

    function testCreateNativeEscrow() public {
        vm.startPrank(sender);
        
        vm.expectEmit(true, true, false, true);
        emit EscrowStatusChange(1, uint8(TriaEscrow.EscrowStatus.CREATED), block.timestamp);
        
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        (
            uint256 orderId,
            address payable escrowSender,
            address payable escrowRecipient,
            TriaEscrow.AssetType assetType,
            ,
            TriaEscrow.EscrowStatus status,
            uint256 amount,
            ,
            ,
            ,
        ) = escrow.escrows(1);

        assertEq(orderId, 1);
        assertEq(escrowSender, sender);
        assertEq(escrowRecipient, recipient);
        assertEq(uint8(assetType), uint8(TriaEscrow.AssetType.NATIVE));
        assertEq(uint8(status), uint8(TriaEscrow.EscrowStatus.CREATED));
        assertEq(amount, ESCROW_AMOUNT);
        
        vm.stopPrank();
    }

    function testCreateNativeEscrowWrongAmount() public {
        vm.startPrank(sender);
        
        vm.expectRevert(TriaEscrow.TriaEscrow_AmountNotCorrect.selector);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT - 1);
        
        vm.stopPrank();
    }

    function testCreateNativeEscrowInvalidRecipient() public {
        vm.startPrank(sender);
        
        vm.expectRevert(TriaEscrow.TriaEscrow_InvalidRecipient.selector);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(address(0)), ESCROW_AMOUNT);
        
        vm.stopPrank();
    }

    /*//////////////////////////////////////////////////////////////
                        ERC20 ESCROW TESTS
    //////////////////////////////////////////////////////////////*/

    function testCreateERC20Escrow() public {
        vm.startPrank(sender);
        
        uint256 fee = (TOKEN_AMOUNT * 50 + 9999) / 10000;
        token.approve(address(escrow), TOKEN_AMOUNT + fee);
        
        vm.expectEmit(true, true, false, true);
        emit EscrowStatusChange(1, uint8(TriaEscrow.EscrowStatus.CREATED), block.timestamp);
        
        escrow.createERC20Escrow(payable(recipient), TOKEN_AMOUNT, address(token));
        
        (
            uint256 orderId,
            address payable escrowSender,
            address payable escrowRecipient,
            TriaEscrow.AssetType assetType,
            ,
            TriaEscrow.EscrowStatus status,
            uint256 amount,
            address currency,
            ,
            uint256 recipientFee,
            uint256 senderFee
        ) = escrow.escrows(1);

        assertEq(orderId, 1);
        assertEq(escrowSender, sender);
        assertEq(escrowRecipient, recipient);
        assertEq(uint8(assetType), uint8(TriaEscrow.AssetType.ERC20));
        assertEq(uint8(status), uint8(TriaEscrow.EscrowStatus.CREATED));
        assertEq(amount, TOKEN_AMOUNT);
        assertEq(currency, address(token));
        assertEq(recipientFee, fee);
        assertEq(senderFee, fee);
        
        vm.stopPrank();
    }

    function testCreateERC20EscrowNotWhitelisted() public {
        ERC20Mock notWhitelisted = new ERC20Mock();
        notWhitelisted.mint(sender, TOKEN_AMOUNT);
        
        vm.startPrank(sender);
        notWhitelisted.approve(address(escrow), TOKEN_AMOUNT);
        
        vm.expectRevert(TriaEscrow.TriaEscrow_AssetNotWhitelisted.selector);
        escrow.createERC20Escrow(payable(recipient), TOKEN_AMOUNT, address(notWhitelisted));
        
        vm.stopPrank();
    }

    /*//////////////////////////////////////////////////////////////
                        ERC721 ESCROW TESTS
    //////////////////////////////////////////////////////////////*/

    function testCreateERC721Escrow() public {
        vm.startPrank(sender);
        
        nft.approve(address(escrow), NFT_TOKEN_ID);
        
        TriaEscrow.NFTData memory nftData = TriaEscrow.NFTData({
            contractAddress: address(nft),
            tokenId: NFT_TOKEN_ID
        });
        
        vm.expectEmit(true, true, false, true);
        emit EscrowStatusChange(1, uint8(TriaEscrow.EscrowStatus.CREATED), block.timestamp);
        
        escrow.createERC721Escrow(payable(recipient), nftData);
        
        assertEq(nft.ownerOf(NFT_TOKEN_ID), address(escrow));
        
        vm.stopPrank();
    }

    function testCreateERC721EscrowNotWhitelisted() public {
        ERC721Mock notWhitelisted = new ERC721Mock("NotWhitelisted", "NW");
        notWhitelisted.mint(sender, NFT_TOKEN_ID);
        
        vm.startPrank(sender);
        notWhitelisted.approve(address(escrow), NFT_TOKEN_ID);
        
        TriaEscrow.NFTData memory nftData = TriaEscrow.NFTData({
            contractAddress: address(notWhitelisted),
            tokenId: NFT_TOKEN_ID
        });
        
        vm.expectRevert(TriaEscrow.TriaEscrow_AssetNotWhitelisted.selector);
        escrow.createERC721Escrow(payable(recipient), nftData);
        
        vm.stopPrank();
    }

    /*//////////////////////////////////////////////////////////////
                        STATUS CHANGE TESTS
    //////////////////////////////////////////////////////////////*/

    function testMarkEscrowAsPaid() public {
        // Create escrow
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        // Mark as paid by recipient
        vm.startPrank(recipient);
        
        vm.expectEmit(true, true, false, true);
        emit EscrowStatusChange(1, uint8(TriaEscrow.EscrowStatus.FIAT_PAID), block.timestamp);
        
        escrow.markEscrowAsPaid(1);
        
        (,,,,, TriaEscrow.EscrowStatus status,,,,,) = escrow.escrows(1);
        assertEq(uint8(status), uint8(TriaEscrow.EscrowStatus.FIAT_PAID));
        
        vm.stopPrank();
    }

    function testMarkEscrowAsPaidOnlyRecipient() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(sender);
        vm.expectRevert(TriaEscrow.TriaEscrow_NotRecipient.selector);
        escrow.markEscrowAsPaid(1);
    }

    function testMarkEscrowAsPaidWrongStatus() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(recipient);
        escrow.markEscrowAsPaid(1);
        
        vm.prank(recipient);
        vm.expectRevert(TriaEscrow.TriaEscrow_StatusMustBeCreated.selector);
        escrow.markEscrowAsPaid(1);
    }

    function testReleaseEscrow() public {
        // Create and mark as paid
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(recipient);
        escrow.markEscrowAsPaid(1);
        
        uint256 recipientBalanceBefore = recipient.balance;
        
        // Release escrow
        vm.startPrank(sender);
        
        vm.expectEmit(true, true, false, true);
        emit EscrowStatusChange(1, uint8(TriaEscrow.EscrowStatus.RELEASED), block.timestamp);
        
        escrow.releaseEscrow(1);
        
        (,,,,, TriaEscrow.EscrowStatus status,,,,,) = escrow.escrows(1);
        assertEq(uint8(status), uint8(TriaEscrow.EscrowStatus.RELEASED));
        
        vm.stopPrank();
    }

    function testReleaseEscrowOnlySender() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(recipient);
        escrow.markEscrowAsPaid(1);
        
        vm.prank(recipient);
        vm.expectRevert(TriaEscrow.TriaEscrow_NotSender.selector);
        escrow.releaseEscrow(1);
    }

    function testReleaseEscrowRequiresPaidStatus() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(sender);
        vm.expectRevert(TriaEscrow.TriaEscrow_PaidStatusRequired.selector);
        escrow.releaseEscrow(1);
    }

    /*//////////////////////////////////////////////////////////////
                        APPEAL TESTS
    //////////////////////////////////////////////////////////////*/

    function testAppealEscrowBySender() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.startPrank(sender);
        
        vm.expectEmit(true, true, false, true);
        emit EscrowStatusChange(1, uint8(TriaEscrow.EscrowStatus.APPEAL), block.timestamp);
        
        escrow.appealEscrow(1);
        
        (,,,,, TriaEscrow.EscrowStatus status,,,,,) = escrow.escrows(1);
        assertEq(uint8(status), uint8(TriaEscrow.EscrowStatus.APPEAL));
        
        vm.stopPrank();
    }

    function testAppealEscrowByRecipient() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(recipient);
        escrow.markEscrowAsPaid(1);
        
        vm.startPrank(recipient);
        escrow.appealEscrow(1);
        
        (,,,,, TriaEscrow.EscrowStatus status,,,,,) = escrow.escrows(1);
        assertEq(uint8(status), uint8(TriaEscrow.EscrowStatus.APPEAL));
        
        vm.stopPrank();
    }

    function testAppealEscrowUnauthorized() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        address unauthorized = makeAddr("unauthorized");
        vm.prank(unauthorized);
        vm.expectRevert(TriaEscrow.TriaEscrow_NotOwner.selector);
        escrow.appealEscrow(1);
    }

    function testRefundEscrow() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(sender);
        escrow.appealEscrow(1);
        
        uint256 senderBalanceBefore = sender.balance;
        
        vm.expectEmit(true, true, false, true);
        emit EscrowStatusChange(1, uint8(TriaEscrow.EscrowStatus.REFUNDED), block.timestamp);
        
        escrow.refundEscrow(1);
        
        (,,,,, TriaEscrow.EscrowStatus status,,,,,) = escrow.escrows(1);
        assertEq(uint8(status), uint8(TriaEscrow.EscrowStatus.REFUNDED));
    }

    function testRefundEscrowOnlyOwner() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(sender);
        escrow.appealEscrow(1);
        
        vm.prank(sender);
        vm.expectRevert();
        escrow.refundEscrow(1);
    }

    function testRefundEscrowRequiresAppealStatus() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.expectRevert(TriaEscrow.TriaEscrow_StatusMustBeAppeal.selector);
        escrow.refundEscrow(1);
    }

    /*//////////////////////////////////////////////////////////////
                        CANCEL TESTS
    //////////////////////////////////////////////////////////////*/

    function testCancelEscrow() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        uint256 senderBalanceBefore = sender.balance;
        
        vm.startPrank(sender);
        
        vm.expectEmit(true, true, false, true);
        emit EscrowStatusChange(1, uint8(TriaEscrow.EscrowStatus.CANCELLED), block.timestamp);
        
        escrow.cancelEscrow(1);
        
        (,,,,, TriaEscrow.EscrowStatus status,,,,,) = escrow.escrows(1);
        assertEq(uint8(status), uint8(TriaEscrow.EscrowStatus.CANCELLED));
        
        vm.stopPrank();
    }

    function testCancelEscrowOnlySender() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(recipient);
        vm.expectRevert(TriaEscrow.TriaEscrow_NotSender.selector);
        escrow.cancelEscrow(1);
    }

    function testCancelEscrowRequiresCreatedStatus() public {
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        vm.prank(recipient);
        escrow.markEscrowAsPaid(1);
        
        vm.prank(sender);
        vm.expectRevert(TriaEscrow.TriaEscrow_StatusMustBeCreated.selector);
        escrow.cancelEscrow(1);
    }

    /*//////////////////////////////////////////////////////////////
                        ADMIN TESTS
    //////////////////////////////////////////////////////////////*/

    function testSetAssetWhitelist() public {
        address newAsset = makeAddr("newAsset");
        
        vm.expectEmit(true, false, false, true);
        emit EscrowAssetWhitelisted(newAsset, true, block.timestamp);
        
        escrow.setAssetWhitelist(newAsset, true);
        
        (bool isWhitelisted) = escrow.whitelistedAsset(newAsset);
        assertTrue(isWhitelisted);
    }

    function testSetAssetWhitelistOnlyOwner() public {
        address newAsset = makeAddr("newAsset");
        
        vm.prank(sender);
        vm.expectRevert();
        escrow.setAssetWhitelist(newAsset, true);
    }

    /*//////////////////////////////////////////////////////////////
                        SEQUENCER TESTS
    //////////////////////////////////////////////////////////////*/

    function testOrderIdSequencer() public {
        assertEq(escrow.orderIdSequencer(), 1);
        
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        assertEq(escrow.orderIdSequencer(), 2);
        
        vm.prank(sender);
        escrow.createNativeEscrow{value: ESCROW_AMOUNT}(payable(recipient), ESCROW_AMOUNT);
        
        assertEq(escrow.orderIdSequencer(), 3);
    }

    function testProtocolFee() public {
        assertEq(escrow.protocolFeeBps(), 50); // 0.5%
    }
}
