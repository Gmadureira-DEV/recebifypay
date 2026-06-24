import crypto from "crypto";

const PIXEL_ID = process.env.META_PIXEL_ID || process.env.VITE_META_PIXEL_ID || "1314726484060736";
const ACCESS_TOKEN = process.env.META_ACCESS_TOKEN || process.env.META_CAPI_TOKEN;

/**
 * Normalizes and hashes a string using SHA-256 for Meta user data compliance.
 */
export function hashSHA256(value: string): string {
  if (!value) return "";
  return crypto
    .createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex");
}

export interface CapiUserData {
  email?: string;
  phone?: string;
  clientIp?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
}

export interface CapiEventData {
  eventName: string;
  eventID?: string;
  eventTime?: number; // Unix timestamp in seconds
  eventSourceUrl?: string;
  userData: CapiUserData;
  customData?: Record<string, any>;
}

/**
 * Sends a server-side event to Meta Conversions API.
 */
export async function sendCapiEvent(event: CapiEventData): Promise<boolean> {
  if (!ACCESS_TOKEN) {
    console.warn(`[Meta CAPI] Access token not configured. Skipping event: ${event.eventName}`);
    return false;
  }

  // Format phone number to E.164 if possible before hashing
  let formattedPhone = event.userData.phone || "";
  if (formattedPhone) {
    formattedPhone = formattedPhone.replace(/\D/g, "");
    if (!formattedPhone.startsWith("+") && formattedPhone.length > 0) {
      // If it doesn't have country code but looks Brazilian, add 55
      if (formattedPhone.length === 10 || formattedPhone.length === 11) {
        formattedPhone = "55" + formattedPhone;
      }
    }
  }

  const payload = {
    data: [
      {
        event_name: event.eventName,
        event_time: event.eventTime || Math.floor(Date.now() / 1000),
        event_id: event.eventID,
        event_source_url: event.eventSourceUrl || "https://recebifypay.lovable.app",
        action_source: "website",
        user_data: {
          em: event.userData.email ? [hashSHA256(event.userData.email)] : undefined,
          ph: formattedPhone ? [hashSHA256(formattedPhone)] : undefined,
          client_ip_address: event.userData.clientIp || undefined,
          client_user_agent: event.userData.userAgent || undefined,
          fbp: event.userData.fbp || undefined,
          fbc: event.userData.fbc || undefined,
        },
        custom_data: event.customData,
      },
    ],
  };

  try {
    const response = await fetch(
      `https://graph.facebook.com/v19.0/${PIXEL_ID}/events?access_token=${ACCESS_TOKEN}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Meta CAPI] Error response from Facebook API for ${event.eventName}:`, errorText);
      return false;
    }

    const resData = await response.json();
    console.log(`[Meta CAPI] Event ${event.eventName} sent successfully:`, resData);
    return true;
  } catch (err) {
    console.error(`[Meta CAPI] Exception failed to send event ${event.eventName}:`, err);
    return false;
  }
}
