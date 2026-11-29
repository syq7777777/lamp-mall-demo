const { localizeTitle, localizeBrand, localizeSkuLabel } = require('./content-i18n')

const EN = {
  pending_payment: { label: 'Unpaid', hint: 'The platform is confirming your order.' },
  pending_confirm: { label: 'To confirm', hint: 'Waiting for the merchant to confirm. Auto-cancel after 24 hours.' },
  pending_ship: { label: 'To ship', hint: 'The merchant is preparing your order. Auto-cancel after 48 hours without shipment.' },
  shipped: { label: 'Shipped', hint: 'The merchant has shipped your order. Auto-complete after 7 days without confirmation.' },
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

function inferStatus(node) {
  if (node.status) return node.status
  const text = node.text || ''
  if (text.indexOf('提交') >= 0) return 'created'
  if (text.indexOf('支付') >= 0) return 'paid'
  if (text.indexOf('确认') >= 0) return 'pending_confirm'
  if (text.indexOf('发货') >= 0) return 'shipped'
  if (text.indexOf('完成') >= 0) return 'completed'
  if (text.indexOf('取消') >= 0) return 'cancelled'
  return ''
}

function localizeOrder(order, lang) {
  if (!order || lang !== 'en') return order
  const meta = EN[order.status]
  const timelineView = (order.timelineView || []).map((node) => {
    const status = inferStatus(node)
    return Object.assign({}, node, {
      status,
      text: TIMELINE_EN[status] || node.text,
      operator: node.operator === '顾客' ? 'Customer' : node.operator === '系统' ? 'System' : (node.operator ? 'Merchant' : 'System'),
    })
  })
  return Object.assign({}, order, {
    statusLabel: meta ? meta.label : order.statusLabel,
    statusHint: meta ? meta.hint : order.statusHint,
    paymentLabel: order.paymentLabel ? (/微信|支付/.test(order.paymentLabel) ? 'WeChat Pay' : 'Platform payment') : '',
    cancelReason: order.cancelReason ? 'Order cancelled' : order.cancelReason,
    merchantName: localizeBrand(order.merchantName, lang),
    items: (order.items || []).map((item) => Object.assign({}, item, {
      title: localizeTitle(item.title, lang),
      skuLabel: localizeSkuLabel(item.skuLabel, lang),
      merchantName: localizeBrand(item.merchantName, lang),
    })),
    timelineView,
  })
}

module.exports = { localizeOrder }
