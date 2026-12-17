"use client";

import { useState, type FormEvent } from "react";
import { useSignUp } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { GoogleAuthButton } from "@/components/GoogleAuthButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  evaluatePassword,
  MIN_PASSWORD_LENGTH,
  validateStandardPassword,
} from "@/lib/password";

export default function SignUpPage() {
  const { signUp } = useSignUp();
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const passwordRules = evaluatePassword(password);

  async function handleGoogleSignUp() {
    if (!signUp) return;
    setError("");
    setInfo("");
    setIsGoogleLoading(true);

    try {
      const result = await signUp.sso({
        strategy: "oauth_google",
        redirectUrl: "/dashboard",
        redirectCallbackUrl: "/sso-callback",
      });
      if (result.error) {
        setError(result.error.message);
        setIsGoogleLoading(false);
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to sign up with Google."
      );
      setIsGoogleLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signUp) return;

    setError("");
    setInfo("");

    const passwordError = validateStandardPassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    const trimmedEmail = emailAddress.trim();
    setIsSubmitting(true);

    try {
      const result = await signUp.password({
        emailAddress: trimmedEmail,
        password,
      });

      if (result.error) {
        setError(result.error.message);
      } else if (
        signUp.status === "missing_requirements" ||
        signUp.unverifiedFields.includes("email_address")
      ) {
        const verification = await signUp.verifications.sendEmailCode();
        if (verification.error) {
          setError(verification.error.message);
        } else {
          setPendingVerification(true);
          setInfo(`We sent a 6-digit OTP verification code to ${trimmedEmail}.`);
        }
      } else if (signUp.status === "complete") {
        await signUp.finalize();
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to create your account."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signUp) return;

    setError("");
    setIsSubmitting(true);

    try {
      const result = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      });
      if (result.error) {
        setError(result.error.message);
      } else if (signUp.status === "complete") {
        await signUp.finalize();
        router.replace("/dashboard");
        router.refresh();
      } else {
        setError(
          "Email verification is incomplete. Check the OTP code and try again."
        );
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to verify your email."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendCode() {
    if (!signUp) return;
    setError("");
    setInfo("");
    try {
      const verification = await signUp.verifications.sendEmailCode();
      if (verification.error) {
        setError(verification.error.message);
      } else {
        setInfo("A new 6-digit OTP code has been sent to your email.");
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Failed to resend code."
      );
    }
  }

  async function handleChangeEmail() {
    setPendingVerification(false);
    setCode("");
    setError("");
    setInfo("");
    if (signUp) {
      await signUp.reset();
    }
  }

  return (
    <AuthShell
      mode="sign-up"
      title={pendingVerification ? "Verify your email" : "Create your account"}
      subtitle={
        pendingVerification
          ? "Enter the 6-digit OTP code we sent to confirm your address."
          : "Continue with Google or create an account with email OTP verification."
      }
    >
      {!pendingVerification ? (
        <div className="space-y-5">
          <GoogleAuthButton
            label="Continue with Google"
            onClick={() => void handleGoogleSignUp()}
            disabled={isSubmitting}
            isLoading={isGoogleLoading}
          />

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-border" />
            <span className="px-3 text-xs text-muted-foreground">
              or sign up with email
            </span>
            <div className="flex-1 border-t border-border" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                className="block text-[13px] font-medium text-foreground"
                htmlFor="email"
              >
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@gmail.com"
                value={emailAddress}
                onChange={(event) => setEmailAddress(event.target.value)}
                disabled={isSubmitting || isGoogleLoading}
                className="h-10"
                required
              />
            </div>

            <div className="space-y-2">
              <label
                className="block text-[13px] font-medium text-foreground"
                htmlFor="password"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Min. 8 chars (Aa1!)"
                  minLength={MIN_PASSWORD_LENGTH}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={isSubmitting || isGoogleLoading}
                  className="h-10 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Standard 8-character password checklist */}
              <ul
                aria-label="Password requirements"
                className="grid grid-cols-1 gap-1 pt-0.5 sm:grid-cols-2"
              >
                {passwordRules.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                      rule.met
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {rule.met ? (
                      <Check className="h-3 w-3 shrink-0 stroke-[2.5]" />
                    ) : (
                      <span className="ml-0.5 mr-0.5 inline-block h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
                    )}
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div id="clerk-captcha" />

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || isGoogleLoading}
              className="mt-1 w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending verification OTP...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <p className="pt-2 text-center text-[13px] text-muted-foreground">
              Already have an account?{" "}
              <Link
                href="/sign-in"
                className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
              >
                Sign in
              </Link>
            </p>
          </form>
        </div>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          {info && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>{info}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <label
              className="block text-[13px] font-medium text-foreground"
              htmlFor="code"
            >
              Verification code (OTP)
            </label>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              disabled={isSubmitting}
              className="h-11 text-center font-mono text-base tracking-[0.28em] tabular-nums"
              required
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying OTP...
              </>
            ) : (
              <>
                Verify and continue
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>

          <div className="flex items-center justify-between pt-2 text-[13px]">
            <button
              type="button"
              onClick={() => void handleChangeEmail()}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Change email
            </button>
            <button
              type="button"
              onClick={() => void handleResendCode()}
              className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
            >
              Resend OTP
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
