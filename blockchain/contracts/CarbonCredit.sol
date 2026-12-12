// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title CarbonCredit - on-chain authority for credit ownership and lifecycle.
/// @dev Quantity unit = 0.01 credit (so 1.64 credits = 164). Prices are wei per unit.
contract CarbonCredit {
    address public admin;
    uint256 public creditCount;

    struct Credit {
        uint256 id; address owner; uint256 quantity; string project;
        uint256 pricePerUnit; bool listed; bool retired; uint256 issuedAt;
    }
    struct TxRecord {
        uint256 id; string kind; uint256 creditId; address fromAddr; address toAddr;
        uint256 quantity; uint256 value; uint256 timestamp;
    }

    mapping(address => bool) public registered;
    mapping(uint256 => Credit) public credits;
    TxRecord[] private history;

    event CompanyRegistered(address indexed company);
    event CreditIssued(uint256 indexed id, address indexed to, uint256 quantity, string project);
    event CreditListed(uint256 indexed id, address indexed owner, uint256 pricePerUnit);
    event CreditPurchased(uint256 indexed id, uint256 indexed newId, address indexed buyer, address seller, uint256 quantity, uint256 value);
    event CreditRetired(uint256 indexed id, address indexed owner, uint256 quantity);

    modifier onlyAdmin() { require(msg.sender == admin, "Only admin"); _; }

    constructor() { admin = msg.sender; }

    function _log(string memory kind, uint256 cid, address f, address t, uint256 q, uint256 v) private {
        history.push(TxRecord(history.length + 1, kind, cid, f, t, q, v, block.timestamp));
    }

    function registerCompany(address company) external onlyAdmin {
        require(company != address(0), "Zero address");
        require(!registered[company], "Already registered");
        registered[company] = true;
        _log("REGISTER", 0, address(0), company, 0, 0);
        emit CompanyRegistered(company);
    }

    function issueCredit(address to, uint256 quantity, string calldata project) external onlyAdmin returns (uint256 id) {
        require(registered[to], "Company not registered");
        require(quantity > 0, "Quantity must be positive");
        id = ++creditCount;
        credits[id] = Credit(id, to, quantity, project, 0, false, false, block.timestamp);
        _log("ISSUE", id, address(0), to, quantity, 0);
        emit CreditIssued(id, to, quantity, project);
    }

    function listForSale(uint256 id, uint256 pricePerUnit) external {
        Credit storage c = credits[id];
        require(c.id != 0, "Unknown credit");
        require(c.owner == msg.sender, "Not owner");
        require(!c.retired, "Credit retired");
        require(pricePerUnit > 0, "Price must be positive");
        c.listed = true; c.pricePerUnit = pricePerUnit;
        _log("LIST", id, msg.sender, address(0), c.quantity, pricePerUnit);
        emit CreditListed(id, msg.sender, pricePerUnit);
    }

    function purchaseCredit(uint256 id, uint256 quantity) external payable {
        Credit storage c = credits[id];
        require(c.id != 0 && c.listed && !c.retired, "Not listed");
        require(registered[msg.sender], "Buyer not registered");
        require(msg.sender != c.owner, "Buyer is owner");
        require(quantity > 0 && quantity <= c.quantity, "Invalid quantity");
        uint256 cost = quantity * c.pricePerUnit;
        require(msg.value == cost, "Incorrect payment");

        address seller = c.owner;
        uint256 newId = id;
        if (quantity == c.quantity) {
            c.owner = msg.sender; c.listed = false; c.pricePerUnit = 0;
        } else {
            c.quantity -= quantity;
            newId = ++creditCount;
            credits[newId] = Credit(newId, msg.sender, quantity, c.project, 0, false, false, block.timestamp);
        }
        _log("PURCHASE", id, seller, msg.sender, quantity, cost);
        emit CreditPurchased(id, newId, msg.sender, seller, quantity, cost);
        (bool ok, ) = payable(seller).call{value: cost}(""); // effects first (checks-effects-interactions)
        require(ok, "Payment failed");
    }

    function retireCredit(uint256 id) external {
        Credit storage c = credits[id];
        require(c.id != 0, "Unknown credit");
        require(c.owner == msg.sender, "Not owner");
        require(!c.retired, "Already retired");
        c.retired = true; c.listed = false; c.pricePerUnit = 0;
        _log("RETIRE", id, msg.sender, address(0), c.quantity, 0);
        emit CreditRetired(id, msg.sender, c.quantity);
    }

    function getTransactionHistory() external view returns (TxRecord[] memory) { return history; }
}
