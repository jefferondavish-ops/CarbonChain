const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CarbonCredit", () => {
  let c, admin, seller, buyer, other;
  const PRICE = ethers.parseEther("0.001");
  beforeEach(async () => {
    [admin, seller, buyer, other] = await ethers.getSigners();
    c = await (await ethers.getContractFactory("CarbonCredit")).deploy();
    await c.registerCompany(seller.address);
    await c.registerCompany(buyer.address);
  });
  const issueAndList = async (qty = 500n) => {
    await c.issueCredit(seller.address, qty, "Wind Farm");
    await c.connect(seller).listForSale(1, PRICE);
  };

  it("1. registers a company (admin only)", async () => {
    expect(await c.registered(seller.address)).to.equal(true);
    await expect(c.connect(other).registerCompany(other.address)).to.be.revertedWith("Only admin");
  });
  it("2. issues credit only to registered company with positive quantity", async () => {
    await expect(c.issueCredit(seller.address, 164n, "Solar")).to.emit(c, "CreditIssued");
    expect((await c.credits(1)).owner).to.equal(seller.address);
    await expect(c.issueCredit(other.address, 1n, "x")).to.be.revertedWith("Company not registered");
    await expect(c.issueCredit(seller.address, 0n, "x")).to.be.revertedWith("Quantity must be positive");
  });
  it("3. lists credit for sale (owner only)", async () => {
    await c.issueCredit(seller.address, 500n, "Wind");
    await expect(c.connect(buyer).listForSale(1, PRICE)).to.be.revertedWith("Not owner");
    await c.connect(seller).listForSale(1, PRICE);
    expect((await c.credits(1)).listed).to.equal(true);
  });
  it("4. completes a purchase and pays the seller", async () => {
    await issueAndList();
    const before = await ethers.provider.getBalance(seller.address);
    await c.connect(buyer).purchaseCredit(1, 500n, { value: PRICE * 500n });
    expect((await ethers.provider.getBalance(seller.address)) - before).to.equal(PRICE * 500n);
  });
  it("5. transfers ownership (full and partial purchase)", async () => {
    await issueAndList();
    await c.connect(buyer).purchaseCredit(1, 200n, { value: PRICE * 200n });
    expect((await c.credits(1)).quantity).to.equal(300n);
    expect((await c.credits(1)).owner).to.equal(seller.address);
    expect((await c.credits(2)).owner).to.equal(buyer.address);
    await c.connect(buyer).purchaseCredit(1, 300n, { value: PRICE * 300n });
    expect((await c.credits(1)).owner).to.equal(buyer.address);
  });
  it("6. rejects incorrect payment, self-purchase and unregistered buyer", async () => {
    await issueAndList();
    await expect(c.connect(buyer).purchaseCredit(1, 10n, { value: PRICE })).to.be.revertedWith("Incorrect payment");
    await expect(c.connect(seller).purchaseCredit(1, 10n, { value: PRICE * 10n })).to.be.revertedWith("Buyer is owner");
    await expect(c.connect(other).purchaseCredit(1, 10n, { value: PRICE * 10n })).to.be.revertedWith("Buyer not registered");
  });
  it("7. keeps transaction history intact and ordered", async () => {
    await issueAndList();
    await c.connect(buyer).purchaseCredit(1, 100n, { value: PRICE * 100n });
    const h = await c.getTransactionHistory();
    expect(h.map((x) => x.kind)).to.deep.equal(["REGISTER", "REGISTER", "ISSUE", "LIST", "PURCHASE"]);
    expect(h[4].toAddr).to.equal(buyer.address);
    expect(h[4].value).to.equal(PRICE * 100n);
  });
  it("8. retires credit (owner only, once) and blocks further sale", async () => {
    await issueAndList();
    await expect(c.connect(buyer).retireCredit(1)).to.be.revertedWith("Not owner");
    await c.connect(seller).retireCredit(1);
    await expect(c.connect(seller).retireCredit(1)).to.be.revertedWith("Already retired");
    await expect(c.connect(buyer).purchaseCredit(1, 1n, { value: PRICE })).to.be.revertedWith("Not listed");
  });
});
