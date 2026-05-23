import { Y as reactExports, P as jsxRuntimeExports } from "./server.mjs";
import { b as useNavigate, c as useSearch, L as Link, t as toast } from "./router-BzQ9V7MC.mjs";
import { L as Logo } from "./Logo-HajnOTxH.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { I as Input } from "./input-CADBaT65.mjs";
import { L as Label } from "./label-Cf9FdSBS.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { s as supabase } from "./client-DIw-DLQZ.mjs";
import { S as Sparkles } from "./sparkles-TQb8a81_.mjs";
import { c as createLucideIcon } from "./createLucideIcon-BAO7klRr.mjs";
import { M as Mail } from "./mail-9C-6UrxE.mjs";
import { L as Lock } from "./lock-DbWTOcME.mjs";
import { A as ArrowRight } from "./arrow-right-DlVTpwAH.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./index-CJ84ac7P.mjs";
const __iconNode = [
  ["path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2", key: "975kel" }],
  ["circle", { cx: "12", cy: "7", r: "4", key: "17ys0d" }]
];
const User = createLucideIcon("user", __iconNode);
const planLabels = {
  starter: "Starter",
  pro: "Pro",
  business: "Business"
};
function CadastroPage() {
  const navigate = useNavigate();
  const {
    plano
  } = useSearch({
    from: "/cadastro"
  });
  const selectedPlan = plano ?? "starter";
  const [name, setName] = reactExports.useState("");
  const [email, setEmail] = reactExports.useState("");
  const [password, setPassword] = reactExports.useState("");
  const [confirm, setConfirm] = reactExports.useState("");
  const [loading, setLoading] = reactExports.useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Senha deve ter no mínimo 6 caracteres.");
    if (password !== confirm) return toast.error("As senhas não conferem.");
    setLoading(true);
    const {
      data,
      error
    } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: {
          display_name: name,
          plan: selectedPlan
        }
      }
    });
    if (error) {
      setLoading(false);
      return toast.error(error.message);
    }
    if (data.user) {
      await supabase.from("profiles").update({
        plan: selectedPlan
      }).eq("user_id", data.user.id);
    }
    setLoading(false);
    toast.success("Conta criada com sucesso!");
    navigate({
      to: "/onboarding"
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid min-h-screen place-items-center bg-secondary/30 p-6", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-sm animate-fade-up", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-8 flex justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Logo, {}) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-3xl font-bold tracking-tight text-center", children: "Crie sua conta" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-center text-sm text-muted-foreground", children: "Comece a automatizar suas cobranças em minutos." }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-5 flex justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "secondary", className: "gap-1.5 rounded-full px-3 py-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3 w-3 text-primary" }),
      "Plano selecionado: ",
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold", children: planLabels[selectedPlan] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: submit, className: "mt-6 space-y-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "Nome completo", id: "name", icon: User, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { id: "name", value: name, onChange: (e) => setName(e.target.value), required: true, maxLength: 120, placeholder: "Seu nome", className: "pl-9" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "E-mail", id: "email", icon: Mail, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { id: "email", type: "email", value: email, onChange: (e) => setEmail(e.target.value), required: true, placeholder: "voce@email.com", className: "pl-9" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "Senha", id: "password", icon: Lock, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { id: "password", type: "password", value: password, onChange: (e) => setPassword(e.target.value), required: true, minLength: 6, placeholder: "Mínimo 6 caracteres", className: "pl-9" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "Confirmar senha", id: "confirm", icon: Lock, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { id: "confirm", type: "password", value: confirm, onChange: (e) => setConfirm(e.target.value), required: true, minLength: 6, placeholder: "Repita a senha", className: "pl-9" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { type: "submit", disabled: loading, className: "w-full gradient-primary text-primary-foreground shadow-soft", children: loading ? "Criando..." : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        "Criar conta grátis ",
        /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "ml-1 h-4 w-4" })
      ] }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-6 text-center text-sm text-muted-foreground", children: [
      "Já tem conta? ",
      /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/login", className: "font-medium text-primary hover:underline", children: "Entrar" })
    ] })
  ] }) });
}
function Field({
  label,
  id,
  icon: Icon,
  children
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: id, children: label }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
      children
    ] })
  ] });
}
export {
  CadastroPage as component
};
