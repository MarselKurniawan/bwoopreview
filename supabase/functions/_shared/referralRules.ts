export interface ActiveProduct {
  status: string | null;
  days_remaining: number;
  validity: number;
  created_at: string;
}

// Eligibility depends on a live contract, never its price or product identity.
export function hasActiveCommissionProduct(products: ActiveProduct[], now = Date.now()): boolean {
  return products.some(product => product.status === 'active' && product.days_remaining > 0 &&
    new Date(product.created_at).getTime() + product.validity * 86400000 > now);
}