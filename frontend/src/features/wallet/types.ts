export type WalletBalance = { available: number; reserved: number };
export type WalletDeal = {
  id: string;
  projectId: string;
  buyerId: string;
  sellerId: string;
  projectTitle: string;
  amount: number;
  status: "reserved" | "delivered" | "completed" | "cancelled";
  deliveryNote: string;
  resolution: string;
  createdAt: string;
  updatedAt: string;
};
export type Withdrawal = {
  id: string;
  userId: string;
  amount: number;
  status: "pending" | "completed" | "rejected" | "cancelled";
  resolution: string;
  createdAt: string;
  resolvedAt?: string;
};
export type WalletEntry = {
  id: string;
  kind: string;
  availableChange: number;
  reservedChange: number;
  availableAfter: number;
  reservedAfter: number;
  referenceId?: string;
  createdAt: string;
};
export type WalletData = {
  balance: WalletBalance;
  entries: WalletEntry[];
  deals: WalletDeal[];
  withdrawals: Withdrawal[];
  hasMore: boolean;
};
export type WalletQuote = {
  projectId: string;
  projectTitle: string;
  sellerName: string;
  amount: number;
  negotiated: boolean;
  available: number;
};
export type WalletAdminData = {
  deals: WalletDeal[];
  withdrawals: Withdrawal[];
  hasMore: boolean;
};
