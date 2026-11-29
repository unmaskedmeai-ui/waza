import { getSupabaseAuthHeaders } from './supabaseService';
/**
 * M-Pesa Daraja API Service
 * Handles communication with Safaricom Daraja API Sandbox, STK Push initiation,
 * polling for transaction confirmation, and callback simulation.
 */

export interface MpesaPaymentRequest {
  amount: number | string;
  phoneNumber: string;
  accountReference: string;
  shortCode?: string;
  commandId?: string;
  billRefNumber?: string;
  consumerKey?: string;
  consumerSecret?: string;
  passkey?: string;
}


export interface MpesaPaymentResponse {
  success: boolean;
  checkoutRequestId?: string;
  merchantRequestId?: string;
  receiptNumber?: string;
  amount?: number;
  phoneNumber?: string;
  accountReference?: string;
  message?: string;
  resultDesc?: string;
}

export interface DarajaCallbackPayload {
  ShortCode?: string;
  CommandID?: string;
  Amount?: string | number;
  Msisdn?: string;
  BillRefNumber?: string;
  TransID?: string;
  FirstName?: string;
  CheckoutRequestID?: string;
  MerchantRequestID?: string;
  ResultCode?: number;
  ResultDesc?: string;
  [key: string]: any;
}

/**
 * Format any Kenyan phone number to 254XXXXXXXXX standard
 */
export function formatMpesaPhoneNumber(phone: string): string {
  let cleaned = phone.toString().replace(/\s+/g, '').replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '254' + cleaned.slice(1);
  } else if (cleaned.startsWith('7') || cleaned.startsWith('1')) {
    cleaned = '254' + cleaned;
  } else if (cleaned.startsWith('+254')) {
    cleaned = cleaned.replace('+', '');
  }
  return cleaned;
}

/**
 * Triggers an STK push payment via Daraja API and returns a Promise
 * that resolves upon payment success or rejects upon cancellation/failure.
 *
 * @param amount - The transaction amount (e.g. 600 or "600")
 * @param phoneNumber - The guardian/parent phone number (e.g. "254708374149" or "0708374149")
 * @param accountReference - Reference identifier for the account (e.g. "0707604313" or "WazaTuition")
 * @param options - Additional options including ShortCode, CommandID, etc.
 */
export function triggerStkPush(
  amount: number | string,
  phoneNumber: string,
  accountReference: string,
  options?: Partial<MpesaPaymentRequest>
): Promise<MpesaPaymentResponse> {
  return new Promise(async (resolve, reject) => {
    try {
      const parsedAmount = Math.round(Number(amount));
      if (!parsedAmount || parsedAmount <= 0) {
        return reject(new Error('Invalid payment amount. Amount must be greater than 0.'));
      }

      const formattedPhone = formatMpesaPhoneNumber(phoneNumber);
      if (!/^254[17]\d{8}$/.test(formattedPhone)) {
        return reject(new Error('Invalid M-Pesa phone number. Please enter a valid Safaricom number.'));
      }

      // Daraja Sandbox Lipa Na M-Pesa Online (LNMO) STK Push requires shortcode 174379
      const shortCode = options?.shortCode || '174379';
      const commandId = options?.commandId || 'CustomerPayBillOnline';
      const billRefNumber = options?.billRefNumber || accountReference;
      const authHeaders = await getSupabaseAuthHeaders();
      if (!authHeaders.Authorization) {
        return reject(new Error('Sign in before initiating an M-Pesa payment.'));
      }

      // 1. Send STK Push request to the authenticated backend proxy
      const response = await fetch('/api/mpesa/stkpush', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          amount: parsedAmount,
          phoneNumber: formattedPhone,
          accountReference: billRefNumber,
          commandId,
        }),
      });


      let initData: any = {};
      try {
        initData = await response.json();
      } catch (e) {
        // In case of non-JSON response
        initData = { success: false, error: 'Server returned an invalid response.' };
      }

      if (!response.ok || !initData.success) {
        return reject(new Error(initData.error || initData.message || 'Failed to initiate M-Pesa STK Push.'));
      }

      const checkoutRequestId: string | undefined = initData.checkoutRequestId;
      const merchantRequestId: string | undefined = initData.merchantRequestId;
      if (!checkoutRequestId || !merchantRequestId) {
        return reject(new Error('The payment gateway returned no valid request identifiers. No payment has been confirmed.'));
      }

      let isSettled = false;
      let pollInterval: any = null;
      let timeoutTimer: any = null;

      const cleanup = () => {
        if (pollInterval) clearInterval(pollInterval);
        if (timeoutTimer) clearTimeout(timeoutTimer);
      };

      // 3. Poll backend query endpoint every 2.5 seconds
      let pollCount = 0;
      const maxPolls = 24; // 60 seconds total

      pollInterval = setInterval(async () => {
        if (isSettled) {
          cleanup();
          return;
        }

        pollCount++;
        if (pollCount > maxPolls) {
          isSettled = true;
          cleanup();
          return reject(new Error('M-Pesa payment request timed out. Please verify your phone and try again.'));
        }

        try {
          const queryRes = await fetch(`/api/mpesa/query/${checkoutRequestId}`, { headers: await getSupabaseAuthHeaders() });
          if (queryRes.ok) {
            const queryData = await queryRes.json();
            if (queryData.status === 'COMPLETED' && typeof queryData.mpesaReceiptNumber === 'string' && queryData.mpesaReceiptNumber.trim()) {
              isSettled = true;
              cleanup();

              const receipt = queryData.mpesaReceiptNumber.trim();

              // Dispatch window event so App.tsx and learner billing update
              window.dispatchEvent(
                new CustomEvent('daraja:callback', {
                  detail: {
                    CheckoutRequestID: checkoutRequestId,
                    ShortCode: shortCode,
                    CommandID: commandId,
                    Amount: parsedAmount,
                    Msisdn: formattedPhone,
                    BillRefNumber: billRefNumber,
                    TransID: receipt,
                    ResultCode: 0,
                    ResultDesc: queryData.resultDesc || 'Payment confirmed via query.',
                  },
                })
              );

              return resolve({
                success: true,
                checkoutRequestId,
                merchantRequestId,
                receiptNumber: receipt,
                amount: parsedAmount,
                phoneNumber: formattedPhone,
                accountReference: billRefNumber,
                message: queryData.resultDesc || 'Payment completed successfully.',
              });
            } else if (queryData.status === 'FAILED') {
              isSettled = true;
              cleanup();
              return reject(new Error(queryData.resultDesc || 'M-Pesa payment was rejected or cancelled on mobile phone.'));
            }
          }
        } catch (err) {
          // Continue polling on transient network glitch
        }
      }, 2500);

      // 4. Global Timeout Guard
      timeoutTimer = setTimeout(() => {
        if (!isSettled) {
          isSettled = true;
          cleanup();
          reject(new Error('Transaction timed out waiting for user M-Pesa PIN input.'));
        }
      }, 62000);

    } catch (err: any) {
      reject(new Error(err?.message || 'Unexpected error communicating with Daraja API.'));
    }
  });
}

/**
 * Fetches recent live M-Pesa transactions and payment records from the backend.
 */
export async function fetchMpesaTransactions(): Promise<{
  success: boolean;
  transactions: any[];
  callbacks: any[];
}> {
  try {
    const res = await fetch('/api/mpesa/transactions', { headers: await getSupabaseAuthHeaders() });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    // Ignore network error
  }
  return { success: false, transactions: [], callbacks: [] };
}

// Attach live trigger to window for programmatic use
if (typeof window !== 'undefined') {
  (window as any).triggerStkPush = triggerStkPush;
}

