import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { ArrowRight, Check, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import logo from "@/assets/logo.png";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import { loginSchema } from "@/utils/validators";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/constants/routes";
import { ROLES } from "@/constants/roles";

// Pulls the most specific, human-readable message out of whatever shape
// the error comes back as (Axios response, API error payload, network
// failure, etc.), and always logs the raw error so the real cause is
// visible in devtools rather than only the generic toast text.
function resolveErrorMessage(error) {
  console.error("Login request failed:", error);

  if (!error?.response && error?.message === "Network Error") {
    return "Network error — please check your internet connection and try again.";
  }

  return (
    error?.response?.data?.message ||
    error?.data?.message ||
    error?.message ||
    "Invalid email or password. Please try again."
  );
}

export function Login() {
  const { login, verifyAdminMfa } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaEmail, setMfaEmail] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaSubmitting, setMfaSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", termsAccepted: false },
  });

  const navigateByRole = (role) => {
    if (role === ROLES.SUPER_ADMIN) {
      navigate(ROUTES.ADMIN);
    } else if (role === ROLES.FINANCE_MANAGER) {
      navigate(ROUTES.FINANCE);
    } else if (role === ROLES.CUSTOMER_SUPPORT) {
      navigate(ROUTES.SUPPORT);
    } else {
      navigate(ROUTES.DASHBOARD);
    }
  };

  async function onSubmit(values) {
    try {
      const res = await login({
        email: values.email,
        password: values.password,
        termsAccepted: values.termsAccepted,
      });
      if (res?.data?.mfaRequired || res?.mfaRequired) {
        setMfaEmail(res?.data?.email || getValues("email"));
        setMfaRequired(true);
        toast.success("A verification code has been sent to your email.");
        return;
      }
      if (res?.success) {
        toast.success(res.message || "Welcome back!");
        navigateByRole(res?.data?.user?.role);
      } else {
        // Login resolved without throwing, but the backend reported
        // failure (e.g. wrong password) — log the payload so the
        // actual reason is inspectable, not just the toast text.
        console.warn("Login unsuccessful:", res);
        toast.error(res?.message || "Login failed. Please check your credentials and try again.");
      }
    } catch (error) {
      toast.error(resolveErrorMessage(error));
    }
  }

  async function onSubmitMfa(event) {
    event.preventDefault();
    if (!/^\d{6}$/.test(mfaCode)) {
      toast.error("Enter the 6-digit verification code from your email.");
      return;
    }
    setMfaSubmitting(true);
    try {
      const res = await verifyAdminMfa({ email: mfaEmail, otp: mfaCode });
      if (res?.success) {
        toast.success(res.message || "Verification successful.");
        navigateByRole(res?.data?.user?.role);
      } else {
        toast.error(res?.message || "Verification failed.");
      }
    } catch (error) {
      toast.error(resolveErrorMessage(error));
    } finally {
      setMfaSubmitting(false);
    }
  }

  const backLinkState = { from: location.pathname + location.search + location.hash };

  return (
    // Break out of the shared mobile shell so the auth screen can own the
    // full viewport on desktop while remaining a clean stacked mobile view.
    <div className="relative left-1/2 -mb-10 w-screen -translate-x-1/2 min-h-screen bg-surface text-text-primary">
      <div className="min-h-screen w-full lg:grid lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
        {/* ───────────────────────── BRANDED PANEL ───────────────────────── */}
        <aside
          className="relative flex flex-col overflow-hidden px-6 pt-10 pb-28 text-white sm:px-10 lg:min-h-screen lg:justify-between lg:px-14 lg:py-12 xl:px-20"
          style={{ background: "linear-gradient(150deg, #5B76E1 0%, #3C4CAC 52%, #131A3D 100%)" }}
        >
          {/* Ambient depth — subtle, no external assets */}
          <div className="pointer-events-none absolute -left-24 -top-24 size-[360px] rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 right-[-10%] size-[420px] rounded-full bg-brand-300/20 blur-3xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)",
              backgroundSize: "26px 26px",
            }}
          />
          <div className="pointer-events-none absolute -right-16 top-24 hidden size-72 rounded-full border border-white/10 lg:block" />

          <div className="relative z-10 flex items-center gap-3 animate-[fadeIn_0.6s_ease-out]">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/95 shadow-lg shadow-brand-950/20 backdrop-blur-sm">
              <img src={logo} alt="SocketMonnie" className="h-8 w-auto object-contain" />
            </div>
            <div className="leading-tight">
              <p className="text-[15px] font-bold tracking-tight">SocketMonnie</p>
              <p className="text-[11px] font-medium text-white/65">Savings, together.</p>
            </div>
          </div>

          <div className="relative z-10 mt-10 max-w-lg lg:mt-0 lg:mb-auto lg:pt-24 animate-[fadeIn_0.7s_ease-out]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-white/90 backdrop-blur-sm">
              <Sparkles className="size-3.5" />
              A better way to grow your money
            </span>
            <h1 className="mt-5 text-[34px] font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-[56px]">
              Your money,
              <br />
              <span className="text-white/85">moving forward.</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">
              Save consistently, build your streak, and unlock loans designed around the community you belong to.
            </p>
          </div>

          {/* Desktop-only glass detail cards — purely decorative, no mock data claims */}
          <div className="relative z-10 mt-10 hidden gap-3 lg:mt-14 lg:flex xl:gap-4">
            <div className="flex-1 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-white/75">
                <ShieldCheck className="size-4" /> Secure by design
              </div>
              <p className="mt-1.5 text-sm font-bold">Protected sessions</p>
            </div>
            <div className="flex-1 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-white/75">
                <Check className="size-4" /> Simple to use
              </div>
              <p className="mt-1.5 text-sm font-bold">Banking, made clear</p>
            </div>
          </div>
        </aside>

        {/* ───────────────────────── FORM PANEL ───────────────────────── */}
        <main className="relative z-20 -mt-12 flex min-h-[60vh] items-start justify-center rounded-t-[32px] bg-surface px-5 pb-14 pt-9 shadow-[0_-18px_45px_-25px_rgba(19,26,61,0.35)] sm:px-8 lg:mt-0 lg:min-h-screen lg:items-center lg:rounded-none lg:px-10 lg:pt-10 lg:shadow-none xl:px-16">
          <div className="w-full max-w-[460px] animate-[fadeIn_0.7s_ease-out]">
            <Card className="rounded-[26px] border border-border/80 bg-card p-6 shadow-card-lift sm:p-8">
              <div className="mb-7">
                <h2 className="text-[26px] font-extrabold tracking-tight text-text-primary sm:text-[30px]">
                  Welcome back
                </h2>
                <p className="mt-1.5 text-sm text-text-secondary">
                  Log in to continue to your SocketMonnie account.
                </p>
              </div>

              {mfaRequired ? (
                <form onSubmit={onSubmitMfa} className="space-y-5" noValidate>
                  <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4 text-sm text-text-secondary">
                    Enter the 6-digit verification code sent to <span className="font-semibold text-text-primary">{mfaEmail}</span>.
                  </div>
                  <FormField
                    name="mfaCode"
                    label="Verification code"
                    icon={ShieldCheck}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    value={mfaCode}
                    onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    register={() => ({ name: "mfaCode" })}
                  />
                  <Button
                    type="submit"
                    fullWidth
                    size="lg"
                    isLoading={mfaSubmitting}
                    icon={ArrowRight}
                    iconPosition="right"
                    className="mt-1 h-14 rounded-2xl bg-gradient-to-r from-[#5B76E1] to-[#32417B] text-[15px] font-bold shadow-lg shadow-brand-900/25"
                  >
                    Verify and sign in
                  </Button>
                  <button
                    type="button"
                    onClick={() => { setMfaRequired(false); setMfaCode(""); }}
                    className="w-full text-center text-xs font-semibold text-brand-600 hover:underline"
                  >
                    Use a different account
                  </button>
                </form>
              ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                <FormField
                  name="email"
                  register={register}
                  errors={errors}
                  label="Email address"
                  icon={Mail}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                />

                <div>
                  <FormField
                    name="password"
                    register={register}
                    errors={errors}
                    label="Password"
                    icon={Lock}
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                  />
                  <div className="mt-2 text-right">
                    <Link
                      to={ROUTES.FORGOT_PASSWORD}
                      className="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700 hover:underline focus-visible:outline-none focus-visible:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                </div>

                {/* Terms acceptance; privacy was recorded at registration. */}
                <div className="space-y-3 border-t border-border pt-4">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-text-secondary">
                    <input
                      type="checkbox"
                      {...register("termsAccepted")}
                      className="mt-0.5 size-4 shrink-0 rounded text-brand-600 focus:ring-brand-200"
                    />
                    <span>
                      I have read and agree to the{" "}
                      <Link
                        to={ROUTES.TERMS}
                        state={backLinkState}
                        className="font-semibold text-brand-600 hover:underline"
                      >
                        Terms and Conditions
                      </Link>{" "}
                      and the{" "}
                      <Link
                        to={ROUTES.PRIVACY}
                        state={backLinkState}
                        className="font-semibold text-brand-600 hover:underline"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                  {errors?.termsAccepted && (
                    <p className="text-xs font-medium text-danger-500">
                      {errors.termsAccepted.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  isLoading={isSubmitting}
                  icon={ArrowRight}
                  iconPosition="right"
                  className="mt-1 h-14 rounded-2xl bg-gradient-to-r from-[#5B76E1] to-[#32417B] text-[15px] font-bold shadow-lg shadow-brand-900/25 transition-transform duration-150 hover:from-[#4A5FD0] hover:to-[#2C3880] hover:shadow-xl active:scale-[0.99] focus-visible:ring-brand-500"
                >
                  Log In
                </Button>
              </form>
              )}

              <div className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">or</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <p className="text-center text-sm text-text-secondary">
                New to SocketMonnie?{" "}
                <Link
                  to={ROUTES.REGISTER}
                  className="font-bold text-brand-600 transition-colors hover:text-brand-700 hover:underline focus-visible:outline-none focus-visible:underline"
                >
                  Create an account
                </Link>
              </p>
            </Card>

            <div className="mt-6 flex items-center justify-center gap-2 text-[11px] font-medium text-text-muted">
              <ShieldCheck className="size-4 text-success-600" />
              Your session is protected with bank-grade security
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
