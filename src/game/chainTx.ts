import { createWalletClient, custom, erc20Abi, type Abi, type Address } from "viem";

import { chain, publicClient, routed, writeContract } from "../lib/chain";
import { markChanged } from "../lib/goodbuild/live";
import { connectWallet, isMiniPay, walletProvider } from "../lib/goodbuild/wallet";

/** Dollar coins that can pay Celo's network fee, per network (MiniPay players hold these, not CELO). */
const FEE_COINS: Record<string, { address: string; decimals: number; feeCurrency: string }[]> = {
  "42220": [
    {
      "address": "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",
      "decimals": 6,
      "feeCurrency": "0x0E2A3e05bc9A16F5292A6170456A710cb89C6f72"
    },
    {
      "address": "0xcebA9300f2b948710d2653dD7B07f33A8B32118C",
      "decimals": 6,
      "feeCurrency": "0x2F25deB3848C207fc8E0c34035B3Ba7fC157602B"
    },
    {
      "address": "0x765DE816845861e75A25fCA122bb6898B8B1282a",
      "decimals": 18,
      "feeCurrency": "0x765DE816845861e75A25fCA122bb6898B8B1282a"
    }
  ],
  "11142220": [
    {
      "address": "0xd077A400968890Eacc75cdc901F0356c943e4fDb",
      "decimals": 6,
      "feeCurrency": "0xe19447B12cb0d0220B2a501D8382be2f61CcF92a"
    },
    {
      "address": "0x01C5C0122039549AD1493B8220cABEdD739BC44E",
      "decimals": 6,
      "feeCurrency": "0xbf1441Ea57f43f35f713431001f35742c88071c7"
    },
    {
      "address": "0xdE9e4C3ce781b4bA68120d6261cbad65ce0aB00b",
      "decimals": 18,
      "feeCurrency": "0xdE9e4C3ce781b4bA68120d6261cbad65ce0aB00b"
    }
  ]
};

/**
 * Send a contract call from a game and wait for it. In a browser it is a normal wallet transaction.
 * Inside MiniPay the network fee is paid in the first dollar coin the player has a few cents of, as
 * a plain (legacy) transaction, which is what MiniPay accepts.
 */
export async function sendGameTx(args: { address: Address; abi: Abi; functionName: string; args?: readonly unknown[] }) {
  if (!isMiniPay()) return writeContract(args);
  const account = await connectWallet();
  const feeCurrency = await feeCoin(account);
  const wallet = createWalletClient({ account, chain, transport: custom(walletProvider()!) });
  // Through GoodBuildTap when the game's contract trusts it, so the tap counts for GoodBuild (D255).
  const hash = await wallet.writeContract({ ...(await routed(args)), feeCurrency, type: "legacy" } as never);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error("That didn't go through. Nothing was taken except the network fee. Please try again.");
  // Balances, items and scores on screen fetch again (D159).
  void markChanged("tx");
  return receipt;
}

async function feeCoin(owner: Address): Promise<Address> {
  for (const coin of FEE_COINS[String(chain.id)] ?? []) {
    try {
      const balance = (await publicClient.readContract({ address: coin.address as Address, abi: erc20Abi, functionName: "balanceOf", args: [owner] } as never)) as bigint;
      if (balance >= 10n ** BigInt(coin.decimals) / 100n) return coin.feeCurrency as Address;
    } catch {
      /* this coin can't be read here: try the next */
    }
  }
  throw new Error("This needs a few cents in USDm, USDT or USDC for the network fee. Add cash and try again.");
}
