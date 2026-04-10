import type {
  PesapalAuthResponse,
  PesapalOrderRequest,
  PesapalOrderResponse,
  PesapalTransactionStatus,
} from '@/types/database';

export { PAYMENT_CONFIG, calculatePaymentAmount } from '@/lib/payments/config';

const PESAPAL_BASE_URLS = {
  sandbox: 'https://cybqa.pesapal.com/pesapalv3',
  production: 'https://pay.pesapal.com/v3',
} as const;

type PesapalEnvironment = keyof typeof PESAPAL_BASE_URLS;
type PesapalAuthContext = {
  token: string;
  baseUrl: string;
};

// Token cache to avoid unnecessary auth calls
const tokenCache = new Map<string, { token: string; expiresAt: Date }>();
const ipnCache = new Map<string, string>();

function getConfiguredEnvironment(): PesapalEnvironment {
  const explicitEnv = process.env.PESAPAL_ENV?.toLowerCase();

  if (explicitEnv === 'sandbox' || explicitEnv === 'test') {
    return 'sandbox';
  }

  if (explicitEnv === 'production' || explicitEnv === 'live') {
    return 'production';
  }

  return process.env.PESAPAL_SANDBOX === 'true' ? 'sandbox' : 'production';
}

function getCandidateBaseUrls() {
  const configuredEnvironment = getConfiguredEnvironment();
  const preferredBaseUrl = PESAPAL_BASE_URLS[configuredEnvironment];
  const fallbackBaseUrl =
    configuredEnvironment === 'sandbox'
      ? PESAPAL_BASE_URLS.production
      : PESAPAL_BASE_URLS.sandbox;

  return [preferredBaseUrl, fallbackBaseUrl];
}

async function parsePesapalResponse<T>(response: Response): Promise<T> {
  const rawBody = await response.text();

  if (!rawBody) {
    throw new Error('Empty response from Pesapal');
  }

  try {
    return JSON.parse(rawBody) as T;
  } catch {
    throw new Error(
      `Unexpected response from Pesapal (${response.status} ${response.statusText})`
    );
  }
}

async function requestAuthToken(baseUrl: string): Promise<PesapalAuthContext> {
  const cachedToken = tokenCache.get(baseUrl);

  if (
    cachedToken &&
    new Date(cachedToken.expiresAt) > new Date(Date.now() + 5 * 60 * 1000)
  ) {
    return { token: cachedToken.token, baseUrl };
  }

  const response = await fetch(`${baseUrl}/api/Auth/RequestToken`, {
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

  const data = await parsePesapalResponse<PesapalAuthResponse>(response);

  if (data.error || data.status !== '200') {
    const errorCode = data.error?.code;
    const errorMessage = data.error?.message || data.message;
    const detail = [errorCode, errorMessage].filter(Boolean).join(': ');

    throw new Error(
      detail
        ? `Failed to authenticate with Pesapal (${detail})`
        : 'Failed to authenticate with Pesapal'
    );
  }

  tokenCache.set(baseUrl, {
    token: data.token,
    expiresAt: new Date(data.expiryDate),
  });

  return { token: data.token, baseUrl };
}

export async function getAuthToken(): Promise<PesapalAuthContext> {
  const baseUrls = getCandidateBaseUrls();
  let firstError: Error | null = null;

  for (const [index, baseUrl] of baseUrls.entries()) {
    try {
      const authContext = await requestAuthToken(baseUrl);

      if (index > 0) {
        console.warn(
          `Pesapal authentication succeeded after falling back to ${baseUrl}. Check PESAPAL_ENV/PESAPAL_SANDBOX configuration.`
        );
      }

      return authContext;
    } catch (error) {
      if (!firstError && error instanceof Error) {
        firstError = error;
      }
    }
  }

  throw firstError || new Error('Failed to authenticate with Pesapal');
}

export async function registerIPN(
  url: string,
  ipnNotificationType: 'GET' | 'POST' = 'POST',
  authContext?: PesapalAuthContext
): Promise<string> {
  const auth = authContext || (await getAuthToken());

  const response = await fetch(`${auth.baseUrl}/api/URLSetup/RegisterIPN`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${auth.token}`,
    },
    body: JSON.stringify({
      url,
      ipn_notification_type: ipnNotificationType,
    }),
  });

  const data = await parsePesapalResponse<{
    ipn_id: string;
    error?: { message?: string };
    status?: string;
    message?: string;
  }>(response);

  if (data.error || data.status !== '200') {
    throw new Error(data.message || 'Failed to register IPN URL');
  }

  return data.ipn_id;
}

export async function getNotificationId(appUrl: string): Promise<string> {
  const configuredNotificationId = process.env.PESAPAL_IPN_ID?.trim();

  if (configuredNotificationId) {
    return configuredNotificationId;
  }

  const authContext = await getAuthToken();
  const cacheKey = `${authContext.baseUrl}:${appUrl}`;
  const cachedNotificationId = ipnCache.get(cacheKey);

  if (cachedNotificationId) {
    return cachedNotificationId;
  }

  const notificationId = await registerIPN(
    `${appUrl}/api/pesapal/ipn`,
    'POST',
    authContext
  );

  ipnCache.set(cacheKey, notificationId);
  return notificationId;
}

export async function submitOrder(order: PesapalOrderRequest): Promise<PesapalOrderResponse> {
  const auth = await getAuthToken();

  const response = await fetch(`${auth.baseUrl}/api/Transactions/SubmitOrderRequest`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${auth.token}`,
    },
    body: JSON.stringify(order),
  });

  const data = await parsePesapalResponse<PesapalOrderResponse>(response);

  if (data.error || data.status !== '200') {
    throw new Error(data.error?.message || 'Failed to submit order');
  }

  return data;
}

export async function getTransactionStatus(orderTrackingId: string): Promise<PesapalTransactionStatus> {
  const auth = await getAuthToken();

  const response = await fetch(
    `${auth.baseUrl}/api/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`,
    {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${auth.token}`,
      },
    }
  );

  const data = await parsePesapalResponse<PesapalTransactionStatus>(response);

  if (data.error) {
    throw new Error(data.error.message || 'Failed to get transaction status');
  }

  return data;
}
