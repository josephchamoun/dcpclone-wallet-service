import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { ethers } from "ethers";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);

// ✅ API key middleware
app.use((req, res, next) => {
  const clientKey = req.headers["x-api-key"];
  if (!clientKey || clientKey !== process.env.API_KEY) {
    return res.status(403).json({ error: "Unauthorized" });
  }
  next();
});

// Generate wallet
app.post("/generate-wallet", (req, res) => {
  const wallet = ethers.Wallet.createRandom();
  res.json({ address: wallet.address, privateKey: wallet.privateKey });
});

// Send funds
app.post("/send-funds", async (req, res) => {
  const { fromPrivateKey, toAddress, amount } = req.body;

  try {
    const wallet = new ethers.Wallet(fromPrivateKey, provider);

    let value;
    if (amount === "ALL") {
  const balance = await provider.getBalance(wallet.address); // bigint
  const gasBuffer = ethers.parseEther("0.000001");           // bigint

  if (balance <= gasBuffer) {
    return res.status(400).json({ error: "Balance too low to send" });
  }

  value = balance - gasBuffer;  // safe subtraction
} else {
  value = ethers.parseEther(amount.toString());
}


    const tx = await wallet.sendTransaction({ to: toAddress, value });
    res.json({ txHash: tx.hash });
  } catch (err) {
    console.error("Send funds error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get balance
app.post("/get-balance", async (req, res) => {
  try {
    const { address } = req.body;
    if (!address) return res.status(400).json({ error: "Address required" });

    const balance = await provider.getBalance(address);
    res.json({ balance: ethers.formatEther(balance) });
  } catch (err) {
    console.error("Balance error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`✅ Wallet service running on http://localhost:${PORT}`));
