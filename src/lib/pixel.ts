export const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || "1314726484060736";

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    _fbq?: any;
  }
}

// Meta Pixel Standard Event Types
export interface StandardProperties {
  value?: number;
  currency?: string;
  content_name?: string;
  content_category?: string;
  content_ids?: string[];
  content_type?: string;
  contents?: Array<{ id: string; quantity: number; item_price?: number }>;
  num_items?: number;
  [key: string]: any; // Allows custom properties
}

export interface LeadProperties extends StandardProperties {}
export interface CompleteRegistrationProperties extends StandardProperties {
  status?: string;
  email?: string; // Hashed or unhashed (helper will hash if needed)
  plan_name?: string;
  timestamp?: number;
}
export interface InitiateCheckoutProperties extends StandardProperties {
  plan?: string;
}
export interface PurchaseProperties extends StandardProperties {
  value: number;       // Required for purchase
  currency: string;   // Required for purchase
  transaction_id?: string;
  plan_name?: string;
}

export interface TrackingOptions {
  eventID?: string;
}

/**
 * Normalizes and hashes an email client-side using browser Crypto API.
 * Safe to run only on the client.
 */
export async function hashEmailClient(email: string): Promise<string> {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    return "";
  }
  try {
    const cleanEmail = email.trim().toLowerCase();
    const encoder = new TextEncoder();
    const data = encoder.encode(cleanEmail);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (err) {
    console.error("[Meta Pixel] Failed to hash email client-side:", err);
    return "";
  }
}

/**
 * Initializes the Meta Pixel on the client-side.
 * This is safe to call multiple times as it checks if fbq is already defined.
 * It will do nothing on the server side.
 */
export function initPixel(): void {
  if (typeof window === "undefined") return;

  // If already initialized, do not re-run setup
  if (window.fbq) return;

  const fbq: any = function (...args: any[]) {
    if (fbq.callMethod) {
      fbq.callMethod.apply(fbq, args);
    } else {
      fbq.queue.push(args);
    }
  };

  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [] as any[];

  window.fbq = fbq;
  window._fbq = fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";

  const firstScript = document.getElementsByTagName("script")[0];
  if (firstScript && firstScript.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }

  window.fbq?.("init", PIXEL_ID);
}

/**
 * Tracks a custom/standard event or any custom payload.
 * Also serves as the base function for all other tracking helpers.
 * Prepared for Meta Conversions API (CAPI) via eventID matching.
 */
export function trackCustom(
  eventName: string,
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  if (typeof window === "undefined" || !window.fbq) {
    // If not initialized on client, or on server
    return;
  }

  if (options?.eventID) {
    window.fbq("track", eventName, properties, { eventID: options.eventID });
  } else {
    window.fbq("track", eventName, properties);
  }
}

/**
 * Tracks custom events specifically (non-standard Meta events).
 */
export function trackCustomEvent(
  eventName: string,
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  if (typeof window === "undefined" || !window.fbq) return;

  if (options?.eventID) {
    window.fbq("trackCustom", eventName, properties, { eventID: options.eventID });
  } else {
    window.fbq("trackCustom", eventName, properties);
  }
}

/**
 * Automatically tracks a PageView event.
 */
export function trackPageView(options?: TrackingOptions): void {
  trackCustom("PageView", undefined, options);
}

/**
 * Tracks a Lead event.
 */
export function trackLead(
  properties?: LeadProperties,
  options?: TrackingOptions
): void {
  trackCustom("Lead", properties, options);
}

/**
 * Tracks a Contact event.
 */
export function trackContact(
  properties?: StandardProperties,
  options?: TrackingOptions
): void {
  trackCustom("Contact", properties, options);
}

/**
 * Tracks a CompleteRegistration event.
 */
export function trackCompleteRegistration(
  properties?: CompleteRegistrationProperties,
  options?: TrackingOptions
): void {
  trackCustom("CompleteRegistration", properties, options);
}

/**
 * Tracks a Login event.
 */
export function trackLogin(
  properties?: StandardProperties,
  options?: TrackingOptions
): void {
  trackCustom("Login", properties, options);
}

/**
 * Tracks an InitiateCheckout event.
 */
export function trackInitiateCheckout(
  properties?: InitiateCheckoutProperties,
  options?: TrackingOptions
): void {
  trackCustom("InitiateCheckout", properties, options);
}

/**
 * Tracks a Purchase event.
 */
export function trackPurchase(
  properties: PurchaseProperties,
  options?: TrackingOptions
): void {
  trackCustom("Purchase", properties, options);
}

/**
 * SaaS Custom Event: TrialStarted
 */
export function trackTrialStarted(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("TrialStarted", properties, options);
}

/**
 * SaaS Custom Event: SubscriptionActivated
 */
export function trackSubscriptionActivated(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("SubscriptionActivated", properties, options);
}

/**
 * SaaS Custom Event: InvoiceCreated
 */
export function trackInvoiceCreated(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("InvoiceCreated", properties, options);
}

/**
 * SaaS Custom Event: FirstInvoicePaid
 */
export function trackFirstInvoicePaid(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("FirstInvoicePaid", properties, options);
}

/**
 * SaaS Custom Event: PixGenerated
 */
export function trackPixGenerated(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("PixGenerated", properties, options);
}

/**
 * SaaS Custom Event: CustomerAdded
 */
export function trackCustomerAdded(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("CustomerAdded", properties, options);
}

/**
 * SaaS Custom Event: DashboardViewed
 */
export function trackDashboardViewed(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("DashboardViewed", properties, options);
}

/**
 * SaaS Custom Event: ReportsViewed
 */
export function trackReportsViewed(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("ReportsViewed", properties, options);
}

/**
 * SaaS Custom Event: SettingsViewed
 */
export function trackSettingsViewed(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("SettingsViewed", properties, options);
}

/**
 * Tracks a StartTrial standard event.
 */
export function trackStartTrial(
  properties?: StandardProperties,
  options?: TrackingOptions
): void {
  trackCustom("StartTrial", properties, options);
}

/**
 * Tracks a Subscribe standard event.
 */
export function trackSubscribe(
  properties?: StandardProperties,
  options?: TrackingOptions
): void {
  trackCustom("Subscribe", properties, options);
}

/**
 * Tracks an AddPaymentInfo standard event.
 */
export function trackAddPaymentInfo(
  properties?: StandardProperties,
  options?: TrackingOptions
): void {
  trackCustom("AddPaymentInfo", properties, options);
}

/**
 * SaaS Custom Event: WhatsAppConnected
 */
export function trackWhatsAppConnected(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("WhatsAppConnected", properties, options);
}

/**
 * SaaS Custom Event: BillingSent
 */
export function trackBillingSent(
  properties?: Record<string, any>,
  options?: TrackingOptions
): void {
  trackCustomEvent("BillingSent", properties, options);
}

