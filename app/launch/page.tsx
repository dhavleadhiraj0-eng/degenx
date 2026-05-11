"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import dynamic from "next/dynamic";
import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";

import {
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  getAssociatedTokenAddress,
  getMinimumBalanceForRentExemptMint,
} from "@solana/spl-token";

import {
  createCreateMetadataAccountV3Instruction,
  PROGRAM_ID as TOKEN_METADATA_PROGRAM_ID,
} from "@metaplex-foundation/mpl-token-metadata";

const WalletMultiButton = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false }
);
const DEGENX_BOND_TREASURY = "6gTvc4Mea9moQ9VVJVeN6RzkRCwF68DJDYq6pfBb3zus";
export default function LaunchPage() {
  const router = useRouter();
  const { connection } = useConnection();
const { publicKey, connected, sendTransaction } = useWallet();

  const [formData, setFormData] = useState({
    name: "",
    symbol: "",
    description: "",
    supply: "",
    website: "",
    twitter: "",
    telegram: "",
    logo_url: "",
    creator_bond: "0.1",
  });

  const [logoPreview, setLogoPreview] = useState("");
  const [launchStatus, setLaunchStatus] = useState("");
const [isLaunching, setIsLaunching] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onloadend = () => {
      setLogoPreview(reader.result as string);
    };

    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLaunching(true);
setLaunchStatus("Checking wallet...");

    if (!connected || !publicKey) {
      alert("Please connect Phantom first.");
      return;
    }

    if (!formData.name || !formData.symbol || !formData.supply) {
      alert("Please fill name, symbol, and supply.");
      return;
    }
    

try {
  const decimals = 6;
  const supplyNumber = Number(formData.supply);

  if (!Number.isFinite(supplyNumber) || supplyNumber <= 0) {
    alert("Please enter a valid token supply.");
    return;
  }
  let mintAddress = "";
let launchTxSignature = "";
let creatorBondTxSignature = "";
let creatorBondLocked = false;
const creatorBondAmountSol = Number(formData.creator_bond || 0);
let onchainStatus = "pending_devnet_sol";
setLaunchStatus("Checking devnet SOL balance...");
  const balance = await connection.getBalance(publicKey);

const hasEnoughDevnetSol = balance >= 0.02 * 1_000_000_000;
setLaunchStatus("Creating SPL token and metadata on Solana devnet...");



  if (hasEnoughDevnetSol) {
  try {
    const mintKeypair = Keypair.generate();
  const lamports = await getMinimumBalanceForRentExemptMint(connection);

  const tokenAccount = await getAssociatedTokenAddress(
    mintKeypair.publicKey,
    publicKey
  );
  const [metadataAccount] = PublicKey.findProgramAddressSync(
  [
    new TextEncoder().encode("metadata"),
    TOKEN_METADATA_PROGRAM_ID.toBuffer(),
    mintKeypair.publicKey.toBuffer(),
  ],
  TOKEN_METADATA_PROGRAM_ID
);

  const tokenAmount =
  BigInt(Math.floor(supplyNumber)) * BigInt(10) ** BigInt(decimals);

  const transaction = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: publicKey,
      newAccountPubkey: mintKeypair.publicKey,
      space: MINT_SIZE,
      lamports,
      programId: TOKEN_PROGRAM_ID,
    }),
    createInitializeMintInstruction(
      mintKeypair.publicKey,
      decimals,
      publicKey,
      publicKey
    ),
    createCreateMetadataAccountV3Instruction(
  {
    metadata: metadataAccount,
    mint: mintKeypair.publicKey,
    mintAuthority: publicKey,
    payer: publicKey,
    updateAuthority: publicKey,
  },
  {
    createMetadataAccountArgsV3: {
      data: {
        name: formData.name.slice(0, 32),
        symbol: formData.symbol.slice(0, 10).toUpperCase(),
        uri: "",
        sellerFeeBasisPoints: 0,
        creators: null,
        collection: null,
        uses: null,
      },
      isMutable: true,
      collectionDetails: null,
    },
  }
),
    createAssociatedTokenAccountInstruction(
      publicKey,
      tokenAccount,
      publicKey,
      mintKeypair.publicKey
    ),
    createMintToInstruction(
      mintKeypair.publicKey,
      tokenAccount,
      publicKey,
      tokenAmount
    )
  );

  transaction.feePayer = publicKey;
transaction.recentBlockhash = (
  await connection.getLatestBlockhash()
).blockhash;

transaction.partialSign(mintKeypair);

launchTxSignature = await sendTransaction(transaction, connection);

  await connection.confirmTransaction(launchTxSignature, "confirmed");

      mintAddress = mintKeypair.publicKey.toBase58();
    onchainStatus = "minted";
  } catch (error) {
    console.error("SPL TOKEN CREATE ERROR:", error);
    onchainStatus = "mint_failed";
  }
} else {
  onchainStatus = "pending_devnet_sol";
  setLaunchStatus("No devnet SOL found. Saving launch as pending on-chain mint...");
}
if (creatorBondAmountSol > 0) {
  const requiredBondLamports = Math.floor(
    creatorBondAmountSol * 1_000_000_000
  );

  const currentBalance = await connection.getBalance(publicKey);

  if (currentBalance < requiredBondLamports + 5_000_000) {
    setLaunchStatus(
      "Not enough devnet SOL for creator bond. Saving launch without locked bond..."
    );
    creatorBondLocked = false;
  } else {
    try {
      setLaunchStatus("Locking creator bond on devnet...");

      const bondTransaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: new PublicKey(DEGENX_BOND_TREASURY),
          lamports: requiredBondLamports,
        })
      );

      creatorBondTxSignature = await sendTransaction(
        bondTransaction,
        connection
      );

      await connection.confirmTransaction(
        creatorBondTxSignature,
        "confirmed"
      );

      creatorBondLocked = true;
    } catch (error) {
      console.warn("CREATOR BOND LOCK SKIPPED:", error);
      setLaunchStatus(
        "Creator bond was not locked. Saving launch without locked bond..."
      );
      creatorBondLocked = false;
    }
  }
}
setLaunchStatus("Saving launch to DegenX...");

    const response = await fetch("/api/tokens", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: formData.name,
        symbol: formData.symbol,
        creator_bond: formData.creator_bond,
        description: formData.description,
        supply: formData.supply,
        website: formData.website,
        twitter: formData.twitter,
        telegram: formData.telegram,
        logo_url: formData.logo_url || logoPreview,
        creatorWallet: publicKey.toBase58(),
        mint_address: mintAddress,
launch_tx_signature: launchTxSignature,
chain: "solana-devnet",
onchain_status: onchainStatus,
creator_bond_tx_signature: creatorBondTxSignature,
creator_bond_locked: creatorBondLocked,
creator_bond_wallet: DEGENX_BOND_TREASURY,
creator_bond_amount_sol: creatorBondAmountSol,

      }),
    });

    const text = await response.text();

let result: any = null;

try {
  result = text ? JSON.parse(text) : null;
} catch (error) {
  console.error("Invalid API response:", text);
  alert("Token creation failed. API did not return valid JSON.");
  return;
}

console.log("CREATE TOKEN RESULT:", result);

if (!response.ok) {
  alert(result?.error || "Failed to create token");
  return;
}

if (!result?.token?.id) {
  alert("Token created, but token ID was not returned.");
  return;
}
setLaunchStatus("Launch saved. Opening token page...");
  router.push(`/token/${result.token.id}`);
} catch (error) {
  console.error("LAUNCH TOKEN ERROR:", error);
  setIsLaunching(false);
  setLaunchStatus("Launch failed. Please try again.");
  alert("Something went wrong while launching the token.");
}
};

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white md:px-8">
      <div className="mx-auto w-full max-w-3xl rounded-3xl border border-zinc-800/80 bg-black/80 p-8 shadow-[0_0_45px_rgba(255,173,0,0.08)]">
        <div className="mb-8 border-b border-zinc-800/80 pb-6 text-center">
  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2">
    <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
    <span className="text-[10px] font-black uppercase tracking-[0.35em] text-orange-300">
      Token Deployment Terminal
    </span>
  </div>

  <h1 className="terminal-glow text-4xl font-black uppercase tracking-tight text-white">
    Launch Your Token
  </h1>

  <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-zinc-400">
    Configure your token profile, supply, socials, and launch metadata before sending it live to the market.
  </p>
</div>
<div className="mb-6">
  <WalletMultiButton />
</div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">Token Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. MoonDoge"
              className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">Token Symbol</label>
            <input
              type="text"
              name="symbol"
              value={formData.symbol}
              onChange={handleChange}
              placeholder="e.g. MDOGE"
              className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Write a short description"
              className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700 text-white min-h-[120px]"
            />
          </div>
          

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">Total Supply</label>
            <input
              type="number"
              name="supply"
              value={formData.supply}
              onChange={handleChange}
              placeholder="e.g. 1000000"
              className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700 text-white"
            />
          </div>
          <div>
  <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">
    Creator Bond
  </label>

  <input
    type="number"
    name="creator_bond"
    min="0"
    step="0.01"
    value={formData.creator_bond}
    onChange={handleChange}
    placeholder="0.1"
    className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700"
  />

  <div className="mt-3 rounded-2xl border border-orange-500/20 bg-orange-500/10 p-4">
    <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-300">
      Creator Conviction Bond
    </p>

    <p className="mt-2 text-sm leading-6 text-zinc-400">
      This amount is shown publicly on your token page as creator skin-in-the-game.
      Higher bonds create stronger buyer confidence.
    </p>
  </div>
</div>

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">Website</label>
            <input
              type="text"
              name="website"
              value={formData.website}
              onChange={handleChange}
              placeholder="https://yourtoken.com"
              className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">Twitter / X</label>
            <input
              type="text"
              name="twitter"
              value={formData.twitter}
              onChange={handleChange}
              placeholder="https://x.com/yourtoken"
              className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">Telegram</label>
            <input
              type="text"
              name="telegram"
              value={formData.telegram}
              onChange={handleChange}
              placeholder="https://t.me/yourtoken"
              className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">Logo</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoChange}
              className="w-full rounded-lg px-4 py-3 bg-zinc-800 border border-zinc-700 text-white"
            />
          </div>

          {logoPreview && (
            <div className="flex justify-center">
              <img
                src={logoPreview}
                alt="Logo Preview"
                className="w-24 h-24 rounded-full object-cover border border-zinc-700"
              />
            </div>
          )}

          {launchStatus && (
  <div className="rounded-2xl border border-orange-500/20 bg-orange-500/10 p-4 text-sm text-orange-100">
    {launchStatus}
  </div>
)}
          

          <button
  type="submit"
  disabled={isLaunching}
  className="w-full bg-white text-black font-semibold py-3 rounded-lg hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
>
  {isLaunching ? "Launching..." : "Continue"}
</button>
        </form>
      </div>
    </main>
  );
}