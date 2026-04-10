import type { PaymentType } from '@/types/database';

export interface PaymentConfig {
  paymentType: PaymentType;
  name: string;
  purpose: string;
  beneficiary: string;
  destinationAccountLabel: string;
  destinationAccountHint: string;
  separationNote: string;
  baseAmount: number;
  surchargePercent: number;
  currency: 'UGX';
  description: string;
}

export const PAYMENT_CONFIG: Record<PaymentType, PaymentConfig> = {
  functional_fees: {
    paymentType: 'functional_fees',
    name: 'Functional Fees',
    purpose: 'University functional fees required before academic verification.',
    beneficiary: 'MUST Finance Office',
    destinationAccountLabel: 'Bank Account A',
    destinationAccountHint: 'University collections account for functional fees.',
    separationNote:
      'This payment is separate from Guild Fees and is settled to the university account.',
    baseAmount: 150000,
    surchargePercent: 2.5,
    currency: 'UGX',
    description: 'MUST Functional Fees Payment',
  },
  guild_fees: {
    paymentType: 'guild_fees',
    name: 'Guild Fees',
    purpose: 'Students guild contribution handled as a separate payment.',
    beneficiary: 'MUST Students Guild',
    destinationAccountLabel: 'Bank Account B',
    destinationAccountHint: 'Guild collections account for student leadership and welfare.',
    separationNote:
      'This payment is separate from Functional Fees and is settled to the guild account.',
    baseAmount: 30000,
    surchargePercent: 2.5,
    currency: 'UGX',
    description: 'MUST Guild Fees Payment',
  },
};

export function getPaymentConfig(paymentType: PaymentType) {
  return PAYMENT_CONFIG[paymentType];
}

export function calculatePaymentAmount(paymentType: PaymentType) {
  const config = getPaymentConfig(paymentType);
  const surcharge = Math.round(config.baseAmount * (config.surchargePercent / 100));

  return {
    baseAmount: config.baseAmount,
    surcharge,
    totalAmount: config.baseAmount + surcharge,
    currency: config.currency,
  };
}
