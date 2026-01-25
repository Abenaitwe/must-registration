import type {
  PesapalAuthResponse,
  PesapalOrderRequest,
  PesapalOrderResponse,
  PesapalTransactionStatus,
} from '@/types/database';

const PESAPAL_BASE_URL = process.env.PESAPAL_SANDBOX === 'true'
  ? 'https://cybqa.pesapal.com/pesapalv3'
  : 'https://pay.pesapal.com/v3';

// Token cache to avoid unnecessary auth calls
let tokenCache: { token: string; expiresAt: Date } | null = null;

export async function getAuthToken(): Promise<string> {
  // Return cached token if still valid (with 5 min buffer)
  if (tokenCache && new Date(tokenCache.expiresAt) > new Date(Date.now() + 5 * 60 * 1000)) {
    return tokenCache.token;
  }

  const response = await fetch(`${PESAPAL_BASE_URL}/api/Auth/RequestToken`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      consumer_key: process.env.PESAPAL_CONSUMER_KEY,
      consumer_secret: process.env.PESAPAL_CONSUMER_SECRET,
    }),
  });

  const data: PesapalAuthResponse = await response.json();

  if (data.error || data.status !== '200') {
    throw new Error(data.message || 'Failed to authenticate with Pesapal');
  }

  tokenCache = {
    token: data.token,
    expiresAt: new Date(data.expiryDate),
  };

  return data.token;
}

export async function registerIPN(
  url: string,
  ipnNotificationType: 'GET' | 'POST' = 'POST'
): Promise<string> {
  const token = await getAuthToken();

  const response = await fetch(`${PESAPAL_BASE_URL}/api/URLSetup/RegisterIPN`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      url,
      ipn_notification_type: ipnNotificationType,
    }),
  });

  const data = await response.json();

  if (data.error || data.status !== '200') {
    throw new Error(data.message || 'Failed to register IPN URL');
  }

  return data.ipn_id;
}

export async function submitOrder(order: PesapalOrderRequest): Promise<PesapalOrderResponse> {
  const token = await getAuthToken();

  const response = await fetch(`${PESAPAL_BASE_URL}/api/Transactions/SubmitOrderRequest`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(order),
  });

  const data: PesapalOrderResponse = await response.json();

  if (data.error || data.status !== '200') {
    throw new Error(data.error?.message || 'Failed to submit order');
  }

  return data;
}

export async function getTransactionStatus(orderTrackingId: string): Promise<PesapalTransactionStatus> {
  const token = await getAuthToken();

  const response = await fetch(
    `${PESAPAL_BASE_URL}/api/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`,
    {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    }
  );

  const data: PesapalTransactionStatus = await response.json();

  if (data.error) {
    throw new Error(data.error.message || 'Failed to get transaction status');
  }

  return data;
}

// Payment configuration
export const PAYMENT_CONFIG = {
  functional_fees: {
    name: 'Functional Fees',
    baseAmount: 150000, // UGX
    surchargePercent: 2.5, // Configurable service charge
    description: 'MUST Functional Fees Payment',
  },
  guild_fees: {
    name: 'Guild Fees',
    baseAmount: 30000, // UGX
    surchargePercent: 2.5,
    description: 'MUST Guild Fees Payment (HFB)',
  },
};

export function calculatePaymentAmount(paymentType: 'functional_fees' | 'guild_fees') {
  const config = PAYMENT_CONFIG[paymentType];
  const surcharge = Math.round(config.baseAmount * (config.surchargePercent / 100));
  return {
    baseAmount: config.baseAmount,
    surcharge,
    totalAmount: config.baseAmount + surcharge,
    currency: 'UGX',
  };
}
