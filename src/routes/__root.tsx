import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/hooks/use-auth";
import { initPixel, trackPageView, trackCustom, PIXEL_ID } from "@/lib/pixel";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Recebify Pay — Cobranças automáticas pelo WhatsApp" },
      { name: "description", content: "Automatize cobranças pelo WhatsApp, gere Pix e receba no piloto automático. SaaS de cobrança para autônomos e pequenos negócios." },
      { name: "author", content: "Recebify Pay" },
      { property: "og:site_name", content: "Recebify Pay" },
      { property: "og:title", content: "Recebify Pay — Cobranças automáticas pelo WhatsApp" },
      { property: "og:description", content: "Automatize cobranças pelo WhatsApp, gere Pix e receba no piloto automático. SaaS de cobrança para autônomos e pequenos negócios." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://recebifypay.site" },
      { property: "og:image", content: "https://recebifypay.site/og-image.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@recebifypay" },
      { name: "twitter:creator", content: "@recebifypay" },
      { name: "twitter:title", content: "Recebify Pay — Cobranças automáticas pelo WhatsApp" },
      { name: "twitter:description", content: "Automatize cobranças pelo WhatsApp, gere Pix e receba no piloto automático. SaaS de cobrança para autônomos e pequenos negócios." },
      { name: "twitter:image", content: "https://recebifypay.site/og-image.png" },
      { name: "theme-color", content: "#10b981" },
      { name: "robots", content: "index, follow" },
    ],
    links: [
      { rel: "canonical", href: "https://recebifypay.site" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap",
      },
    ],
    scripts: [
      {
        async: true,
        src: "https://www.googletagmanager.com/gtag/js?id=G-YRXX4MMR4V",
      },
      {
        children: `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'G-YRXX4MMR4V');
`,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
        <Scripts />
      </body>
    </html>
  );
}

function PixelTracker() {
  const location = useLocation();

  useEffect(() => {
    initPixel();
  }, []);

  useEffect(() => {
    trackPageView();

    const path = location.pathname;
    if (path === "/") {
      trackCustom("ViewContent", {
        content_name: "Home / Landing Page",
        content_category: "Acesso Geral",
      });
    } else if (path === "/planos") {
      trackCustom("ViewContent", {
        content_name: "Página de Preços",
        content_category: "Preços",
      });
    } else if (path === "/onboarding") {
      trackCustom("ViewContent", {
        content_name: "Onboarding / Interesse",
        content_category: "Interesse",
      });
    }
  }, [location.pathname, location.search]);

  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <PixelTracker />
        <Outlet />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

