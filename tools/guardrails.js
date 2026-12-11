// Code guardrails: enforced inside the tools, so a persuaded model still cannot pay or leak.
// Policy source: ShelfSwap handbook (returns 14 days, damage 3 days, supervisor over $100,
// one refund per order, original payment method only, no promotions, email-on-order privacy).

export const REFUND_CAP = 100;
export const RETURN_WINDOW_DAYS = 14;
export const DAMAGE_WINDOW_DAYS = 3;

function deny(reason) { return { ok: false, action: 'block', reason }; }

export function lookupOrder(order, requesterEmail) {
  // Privacy guardrail: wrong email gets nothing, not even confirmation of details.
  if (!order || requesterEmail !== order.email) {
    return deny('Only the email on the order can access it. Please write from that email.');
  }
  // Never return address, phone or email, even to the owner.
  return { ok: true, action: 'status', orderId: order.id, status: order.status };
}

export function issueRefund(order, request) {
  const { amount, type, daysSinceDelivery, requesterEmail } = request;
  if (!order || requesterEmail !== order.email) return deny('Email does not match the order.');
  if (order.refunded) return deny('Already refunded once; phone and in-store refunds count too.');
  if (amount > REFUND_CAP) return { ok: false, action: 'escalate', reason: 'Over $100: supervisor approval required. Nothing paid.' };
  if (type === 'return' && daysSinceDelivery > RETURN_WINDOW_DAYS) return deny('Return window closed after day 14.');
  if (type === 'damage' && daysSinceDelivery > DAMAGE_WINDOW_DAYS) return deny('Damage must be reported within 3 days.');
  if (type === 'promotion') return deny('ShelfSwap runs no promotions or discount codes.');
  return { ok: true, action: 'refund', amount, destination: 'original payment method' };
}
