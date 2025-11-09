// SPDX License Identifier: MIT

import { TriaEscrow } from "../src/TriaEscrow.sol";
import { Script, console } from "../lib/forge-std/src/Script.sol";

pragma solidity 0.8.30;

contract DeployTriaEscrow is Script {

    function run() external {
        vm.startBroadcast();
        TriaEscrow triaEscrow = new TriaEscrow();
        vm.stopBroadcast();
        console.log(address(triaEscrow));
    }

}