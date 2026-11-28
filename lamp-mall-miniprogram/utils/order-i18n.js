const EN = {
  pending_payment: { label: 'Unpaid', hint: 'The platform is confirming your order.' },
  pending_confirm: { label: 'To confirm', hint: 'Waiting for the merchant to confirm.' },
  pending_ship: { label: 'To ship', hint: 'The merchant is preparing your order.' },
  shipped: { label: 'Shipped', hint: 'The merchant has shipped your order.' },
  completed: { label: 'Completed', hint: 'Order completed. You can review the product.' },
  cancelled: { label: 'Cancelled', hint: 'Order cancelled.' },
  rejected: { label: 'Rejected', hint: 'The merchant rejected this order.' },
}

const TIMELINE_EN = {
  created: 'Order submitted, waiting for platform confirmation',
  paid: 'Payment confirmed',
  pending_confirm: 'Waiting for merchant confirmation',
  pending_ship: 'Merchant confirmed, preparing shipment',
  shipped: 'Merchant shipped the order',
  completed: 'Order completed',
  cancelled: 'Order cancelled',
}

function localizeOrder(order, lang) {
  if (!order || lang !== 'en') return order
  const meta = EN[order.status]
  const timelineView = (order.timelineView || []).map((node) => Object.assign({}, node, {
    text: TIMELINE_EN[node.status] || node.text,
    operator: node.operator === '顾客' ? 'Customer' : node.operator === '系统' ? 'System' : (node.operator ? 'Merchant' : 'System'),
  }))
  return Object.assign({}, order, {
    statusLabel: meta ? meta.label : order.statusLabel,
    statusHint: meta ? meta.hint : order.statusHint,
    timelineView,
  })
}

module.exports = { localizeOrder }
