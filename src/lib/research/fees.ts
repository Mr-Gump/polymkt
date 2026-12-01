/**
 * Teaching fee model from the research report:
 * fee = C × r × p × (1 - p)
 * where r comes from CLOB /fee-rate as base_fee / 10000.
 * Actual on-chain sports fees may differ; always treat this as a cost band.
 */

export function feeRateFromBaseFee(baseFeeBps: number): number {
  if (!Number.isFinite(baseFeeBps) || baseFeeBps <= 0) return 0;
  return baseFeeBps / 10_000;
}

export function takerFeeShares(params: {
  shares: number;
  price: number;
  feeRate: number;
}): number {
  const { shares, price, feeRate } = params;
  if (shares <= 0 || feeRate <= 0 || price <= 0 || price >= 1) return 0;
  return shares * feeRate * price * (1 - price);
}

export function takerFeeUsd(params: {
  shares: number;
  price: number;
  feeRate: number;
}): number {
  // Report teaching table charges fee in collateral units ≈ fee_shares * 1 for binary accounting
  // For BUY, fee is often taken in outcome tokens; express USD as fee_shares * price for conservatism band.
  const feeShares = takerFeeShares(params);
  return feeShares * params.price;
}

export function expectedEdgePerShare(params: {
  q: number;
  p: number;
  costPerShare: number;
}): number {
  return params.q - params.p - params.costPerShare;
}

export function completeSetGrossSpread(yesAsk: number, noAsk: number): number {
  return 1 - (yesAsk + noAsk);
}

export function completeSetNetAfterFees(params: {
  yesAsk: number;
  noAsk: number;
  size: number;
  feeRateYes: number;
  feeRateNo: number;
}): {
  gross: number;
  fees: number;
  net: number;
  totalCost: number;
  mergeValue: number;
} {
  const size = params.size;
  const totalCost = size * (params.yesAsk + params.noAsk);
  const mergeValue = size * 1;
  const gross = mergeValue - totalCost;
  const feeYes = takerFeeUsd({ shares: size, price: params.yesAsk, feeRate: params.feeRateYes });
  const feeNo = takerFeeUsd({ shares: size, price: params.noAsk, feeRate: params.feeRateNo });
  const fees = feeYes + feeNo;
  return { gross, fees, net: gross - fees, totalCost, mergeValue };
}
