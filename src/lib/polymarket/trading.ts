import { ClobClient, OrderType, Side } from "@polymarket/clob-client";
import { Wallet } from "@ethersproject/wallet";
import { CLOB_API, CHAIN_ID, getCredentials } from "./config";
import type { OpenOrder } from "./types";

type AddressSigner = {
  getAddress: () => Promise<string>;
  _signTypedData: (...args: unknown[]) => Promise<string>;
};

function requireCreds() {
  const creds = getCredentials();
  if (!creds.canSignL2 || !creds.address) {
    throw new Error("Missing CLOB L2 credentials");
  }
  return creds;
}

function l2AddressSigner(address: string): AddressSigner {
  return {
    getAddress: async () => address,
    _signTypedData: async () => {
      throw new Error("Wallet signing unavailable without POLYMARKET_PRIVATE_KEY");
    },
  };
}

export function getTradingStatus() {
  const creds = getCredentials();
  return {
    address: creds.address ? `${creds.address.slice(0, 6)}…${creds.address.slice(-4)}` : null,
    canSignL2: creds.canSignL2,
    canTrade: creds.canTrade,
  };
}

async function getL2Client() {
  const creds = requireCreds();
  const signer = creds.privateKey
    ? new Wallet(creds.privateKey)
    : l2AddressSigner(creds.address!);

  return new ClobClient(
    CLOB_API,
    CHAIN_ID,
    signer as never,
    {
      key: creds.apiKey!,
      secret: creds.apiSecret!,
      passphrase: creds.apiPassphrase!,
    },
    undefined,
    creds.address,
  );
}

async function getTradingClient() {
  const creds = requireCreds();
  if (!creds.privateKey) {
    throw new Error("Trading requires POLYMARKET_PRIVATE_KEY");
  }
  const signer = new Wallet(creds.privateKey);
  return new ClobClient(
    CLOB_API,
    CHAIN_ID,
    signer,
    {
      key: creds.apiKey!,
      secret: creds.apiSecret!,
      passphrase: creds.apiPassphrase!,
    },
    undefined,
    creds.address,
  );
}

export async function listOpenOrders(): Promise<OpenOrder[]> {
  const client = await getL2Client();
  const orders = await client.getOpenOrders();
  return (orders as OpenOrder[]) ?? [];
}

export async function cancelOrder(orderId: string) {
  const client = await getL2Client();
  return client.cancelOrder({ orderID: orderId });
}

export type PlaceOrderInput = {
  tokenId: string;
  side: "BUY" | "SELL";
  price: number;
  size: number;
  negRisk?: boolean;
  tickSize?: string;
  orderType?: "GTC" | "FOK" | "FAK";
};

export async function placeLimitOrder(input: PlaceOrderInput) {
  if (!(input.price > 0 && input.price < 1)) {
    throw new Error("Price must be between 0 and 1");
  }
  if (!(input.size > 0)) {
    throw new Error("Size must be positive");
  }

  const client = await getTradingClient();
  const tickSize = (input.tickSize ?? "0.01") as "0.1" | "0.01" | "0.001" | "0.0001";
  const options = { tickSize, negRisk: Boolean(input.negRisk) };
  const side = input.side === "BUY" ? Side.BUY : Side.SELL;

  if (input.orderType === "FOK" || input.orderType === "FAK") {
    return client.createAndPostMarketOrder(
      {
        tokenID: input.tokenId,
        amount: input.side === "BUY" ? input.price * input.size : input.size,
        side,
        price: input.price,
        orderType: input.orderType === "FOK" ? OrderType.FOK : OrderType.FAK,
      },
      options,
      input.orderType === "FOK" ? OrderType.FOK : OrderType.FAK,
    );
  }

  return client.createAndPostOrder(
    {
      tokenID: input.tokenId,
      price: input.price,
      size: input.size,
      side,
    },
    options,
    OrderType.GTC,
  );
}
