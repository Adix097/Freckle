import Logo from "@/components/shared/Logo";
import { useState } from "react";
import { useAuth } from "@/features/auth/auth";

type Mode = "login" | "signup" | "code" | "forgot" | "reset";

const inputCls =
  "w-full rounded-full border border-slate bg-ink px-4 py-3 text-sm text-bone outline-none transition-colors placeholder:text-smoke focus:border-ash";

const titles: Record<Mode, string> = {
  login: "Welcome back",
  signup: "Create your account",
  code: "Check your email",
  forgot: "Reset your password",
  reset: "Enter your code",
};

export default function AuthScreen() {
  const a = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = (m: Mode) => {
    setMode(m);
    setErr(null);
    setInfo(null);
  };

  const run = async (fn: () => Promise<string | null>, ok: () => void) => {
    setBusy(true);
    setErr(null);
    setInfo(null);
    const e = await fn();
    setBusy(false);
    if (e) setErr(e);
    else ok();
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (mode === "login")
      return run(
        () => a.signIn(email, password),
        () => {},
      );
    if (mode === "signup") {
      if (!name.trim()) return setErr("Enter your name.");
      if (password.length < 8)
        return setErr("Password must be at least 8 characters.");
      return run(
        () => a.signUp(name, email, password),
        () => go("code"),
      );
    }
    if (mode === "code")
      return run(
        () => a.verifySignup(email, code),
        () => {},
      );
    if (mode === "forgot")
      return run(
        () => a.sendReset(email),
        () => go("reset"),
      );
    if (password.length < 8)
      return setErr("Password must be at least 8 characters.");
    return run(
      () => a.resetPassword(email, code, password),
      () => {
        setPassword("");
        setCode("");
        go("login");
        setInfo("Password changed. Log in with your new password.");
      },
    );
  };

  const resend = () =>
    run(
      () => (mode === "code" ? a.resendSignup(email) : a.sendReset(email)),
      () => setInfo("A new code is on its way."),
    );

  const button = {
    login: "Log in",
    signup: "Sign up",
    code: "Verify",
    forgot: "Send code",
    reset: "Change password",
  }[mode];

  return (
    <div className="scheme-dark grid min-h-dvh place-items-center overflow-y-auto bg-ink px-4 py-8 font-sans text-bone">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-3xl border border-slate bg-graphite p-6 min-[640px]:p-9"
      >
        <div className="mb-7 flex justify-center">
          <Logo big />
        </div>
        <p className="micro-label mb-2 text-center">Archival listening</p>
        <h1 className="mb-1 text-center font-display text-2xl font-bold tracking-tight">
          {titles[mode]}
        </h1>
        <p className="mb-6 text-center text-sm text-smoke">
          {mode === "login"
            ? "Sign in to your Freckle account"
            : mode === "signup"
              ? "Create your Freckle account"
              : "Secure access to your listening archive"}
        </p>
        {(mode === "code" || mode === "reset") && (
          <p className="mb-4 text-sm text-smoke">We sent a code to {email}.</p>
        )}
        {mode === "forgot" && (
          <p className="mb-4 text-sm text-smoke">
            We will email you a code to set a new password.
          </p>
        )}
        <div className="mt-4 flex flex-col gap-4">
          {mode === "signup" && (
            <label className="block">
              <span className="micro-label mb-2 ml-3 block">Your name</span>
              <input
                className={inputCls}
                aria-label="Your name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </label>
          )}
          {mode !== "code" && mode !== "reset" && (
            <label className="block">
              <span className="micro-label mb-2 ml-3 block">Email</span>
              <input
                className={inputCls}
                type="email"
                aria-label="Email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus={mode !== "signup"}
              />
            </label>
          )}
          {(mode === "code" || mode === "reset") && (
            <label className="block">
              <span className="micro-label mb-2 ml-3 block">
                Verification code
              </span>
              <input
                className={`${inputCls} tracking-[0.4em]`}
                inputMode="numeric"
                aria-label="Verification code"
                maxLength={10}
                placeholder="Code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoFocus
              />
            </label>
          )}
          {(mode === "login" || mode === "signup" || mode === "reset") && (
            <label className="block">
              <span className="micro-label mb-2 ml-3 block">
                {mode === "reset" ? "New password" : "Password"}
              </span>
              <input
                className={inputCls}
                type="password"
                aria-label={mode === "reset" ? "New password" : "Password"}
                placeholder={
                  mode === "reset"
                    ? "New password (8+ characters)"
                    : "Password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
        </div>
        {err && (
          <p role="alert" className="mt-3 wrap-break-word text-sm text-ash">
            {err}
          </p>
        )}
        {info && <p className="mt-3 text-sm text-bone">{info}</p>}
        <button
          disabled={busy}
          className="mt-5 w-full rounded-full bg-bone py-3.5 font-bold text-ink transition-transform hover:scale-[1.01] disabled:pointer-events-none disabled:opacity-50"
        >
          {busy ? "Please wait…" : button}
        </button>
        <div className="mt-5 flex flex-col items-center gap-3 text-sm text-smoke">
          {mode === "login" && (
            <>
              <button
                type="button"
                onClick={() => go("forgot")}
                className="hover:text-bone"
              >
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => go("signup")}
                className="hover:text-bone"
              >
                New here? Create an account
              </button>
            </>
          )}
          {mode === "signup" && (
            <button
              type="button"
              onClick={() => go("login")}
              className="hover:text-bone"
            >
              Already have an account? Log in
            </button>
          )}
          {(mode === "code" || mode === "reset") && (
            <button type="button" onClick={resend} className="hover:text-bone">
              Resend code
            </button>
          )}
          {(mode === "code" || mode === "forgot" || mode === "reset") && (
            <button
              type="button"
              onClick={() => go("login")}
              className="hover:text-bone"
            >
              Back to log in
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
