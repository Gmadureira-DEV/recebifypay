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
}
export interface InitiateCheckoutProperties extends StandardProperties {}
export interface PurchaseProperties extends StandardProperties {
  value: number;       // Required for purchase
  currency: string;   // Required for purchase
}

export interface TrackingOptions {
  eventID?: string;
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
 * Tracks a CompleteRegistration event.
 */
export function trackCompleteRegistration(
  properties?: CompleteRegistrationProperties,
  options?: TrackingOptions
): void {
  trackCustom("CompleteRegistration", properties, options);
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
