import { BUSINESS_SETTINGS } from '../config/business';
import { formatNgn, getCartTotals } from '../lib/format';
import type { CartItem, CheckoutFormData, ContactInquiryData } from '../types/domain';

export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${BUSINESS_SETTINGS.whatsappRaw}?text=${encoded}`;
}

export function buildGeneralWhatsAppUrl(): string {
  return buildWhatsAppUrl(
    `Hello ${BUSINESS_SETTINGS.name}, I would like to inquire about today's menu and availability.`
  );
}

export function buildOrderWhatsAppMessage(
  items: CartItem[],
  details: CheckoutFormData
): string {
  const { pricedSubtotal, hasUnpricedItems, allUnpriced } = getCartTotals(items);

  const lines: string[] = [
    `Hello ${BUSINESS_SETTINGS.name}, I would like to place an order:`,
    '',
    ...items.map(
      (entry, index) =>
        `${index + 1}. ${entry.item.name} × ${entry.quantity} — ${
          entry.item.priceNgn === null
            ? 'Price coming soon'
            : formatNgn(entry.item.priceNgn * entry.quantity)
        }`
    ),
    '',
  ];

  if (allUnpriced) {
    lines.push('Estimated Total: Please confirm pricing');
  } else if (hasUnpricedItems) {
    lines.push(
      `Priced Items Subtotal: ${formatNgn(pricedSubtotal)} (+ unpriced items to be confirmed)`
    );
  } else {
    lines.push(`Total: ${formatNgn(pricedSubtotal)}`);
  }

  lines.push('');
  lines.push(`Customer Name: ${details.customerName}`);
  lines.push(`Phone / WhatsApp: ${details.phoneNumber}`);
  lines.push(
    `Order Type: ${details.fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup'}`
  );
  if (details.fulfillmentType === 'delivery' && details.deliveryAddress.trim()) {
    lines.push(`Delivery Location: ${details.deliveryAddress.trim()}`);
  }
  if (details.orderNote.trim()) {
    lines.push(`Note: ${details.orderNote.trim()}`);
  }

  return lines.join('\n');
}

export function buildInquiryWhatsAppMessage(inquiry: ContactInquiryData): string {
  return [
    `Hello ${BUSINESS_SETTINGS.name},`,
    '',
    `Name: ${inquiry.name}`,
    `Phone: ${inquiry.phone}`,
    '',
    `Message: ${inquiry.message}`,
  ].join('\n');
}
