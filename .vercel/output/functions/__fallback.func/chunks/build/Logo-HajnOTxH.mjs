import { P as jsxRuntimeExports } from "./server.mjs";
import { L as Link } from "./router-BzQ9V7MC.mjs";
function Logo({ className = "" }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/", className: `flex items-center gap-2 ${className}`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative h-8 w-8 rounded-lg gradient-primary shadow-glow flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { viewBox: "0 0 24 24", fill: "none", className: "h-5 w-5 text-primary-foreground", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5 12c0-3.866 3.134-7 7-7 2.21 0 4.18 1.024 5.464 2.625", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M19 12c0 3.866-3.134 7-7 7-2.21 0-4.18-1.024-5.464-2.625", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "2", fill: "currentColor" })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-display font-bold text-lg tracking-tight", children: [
      "Recebify",
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-primary", children: "Pay" })
    ] })
  ] });
}
export {
  Logo as L
};
