require("@nomicfoundation/hardhat-toolbox");
module.exports = {
  solidity: "0.8.20",
  networks: {
    // Ganache GUI default 7545/5777; Ganache CLI default 8545 -> override with GANACHE_URL
    ganache: { url: process.env.GANACHE_URL || "http://127.0.0.1:7545", chainId: Number(process.env.GANACHE_CHAIN_ID || 1337) },
  },
};
