"use client";

import { useState, type FormEvent } from "react";
import { useSignIn } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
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
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

type OtpFlowMode = null | "email_code" | "mfa";

export default function SignInPage() {
  const { signIn } = useSignIn();
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [useOtpLogin, setUseOtpLogin] = useState(false);
  const [otpMode, setOtpMode] = useState<OtpFlowMode>(null);
  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleGoogleSignIn() {
    if (!signIn) return;
    setError("");
    setInfo("");
    setIsGoogleLoading(true);

    try {
      const result = await signIn.sso({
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
          : "Unable to sign in with Google."
      );
      setIsGoogleLoading(false);
    }
  }

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signIn) return;

    const trimmedEmail = emailAddress.trim();
    setError("");
    setInfo("");

    if (!useOtpLogin && password.length < MIN_PASSWORD_LENGTH) {
      setError(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
      );
      return;
    }

    setIsSubmitting(true);

    try {
      if (useOtpLogin) {
        const otpResult = await signIn.emailCode.sendCode({
          emailAddress: trimmedEmail,
        });
        if (otpResult.error) {
          setError(otpResult.error.message);
        } else {
          setOtpMode("email_code");
          setInfo(`We sent a 6-digit verification code to ${trimmedEmail}.`);
        }
        return;
      }

      const result = await signIn.password({
        emailAddress: trimmedEmail,
        password,
      });

      if (result.error) {
        setError(result.error.message);
      } else if (signIn.status === "complete") {
        await signIn.finalize();
        router.replace("/dashboard");
        router.refresh();
      } else if (
        signIn.status === "needs_second_factor" ||
        signIn.status === "needs_client_trust"
      ) {
        const mfaResult = await signIn.mfa.sendEmailCode();
        if (mfaResult.error) {
          setError(mfaResult.error.message);
        } else {
          setOtpMode("mfa");
          setInfo(`We sent a 6-digit verification code to ${trimmedEmail}.`);
        }
      } else if (signIn.status === "needs_first_factor") {
        const otpResult = await signIn.emailCode.sendCode();
        if (otpResult.error) {
          setError(otpResult.error.message);
        } else {
          setOtpMode("email_code");
          setInfo(`We sent a 6-digit verification code to ${trimmedEmail}.`);
        }
      } else {
        setError("Additional verification is required to sign in.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signIn || !otpMode) return;

    setError("");
    setIsSubmitting(true);

    try {
      const trimmedCode = code.trim();
      const result =
        otpMode === "mfa"
          ? await signIn.mfa.verifyEmailCode({ code: trimmedCode })
          : await signIn.emailCode.verifyCode({ code: trimmedCode });

      if (result.error) {
        setError(result.error.message);
      } else if (signIn.status === "complete") {
        await signIn.finalize();
        router.replace("/dashboard");
        router.refresh();
      } else {
        setError("Verification is incomplete. Check the code and try again.");
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to verify code."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendOtp() {
    if (!signIn || !otpMode) return;
    setError("");
    setInfo("");
    try {
      const result =
        otpMode === "mfa"
          ? await signIn.mfa.sendEmailCode()
          : await signIn.emailCode.sendCode();
      if (result.error) {
        setError(result.error.message);
      } else {
        setInfo("A new 6-digit verification code has been sent to your email.");
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Failed to resend code."
      );
    }
  }

  async function handleBackToSignIn() {
    setOtpMode(null);
    setCode("");
    setError("");
    setInfo("");
    if (signIn) {
      await signIn.reset();
    }
  }

  return (
    <AuthShell
      mode="sign-in"
      title={otpMode ? "Verify your sign-in" : "Welcome back"}
      subtitle={
        otpMode
          ? "Enter the 6-digit OTP code sent to your email address."
          : "Sign in with Google or your email to open your workspace."
      }
    >
      {otpMode ? (
        <form onSubmit={verifyOtp} className="space-y-4">
          {info && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>{info}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <label
              className="block text-[13px] font-medium text-foreground"
              htmlFor="otp-code"
            >
              Verification code (OTP)
            </label>
            <Input
              id="otp-code"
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
                Verifying...
              </>
            ) : (
              <>
                Verify and sign in
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>

          <div className="flex items-center justify-between pt-2 text-[13px]">
            <button
              type="button"
              onClick={() => void handleBackToSignIn()}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Back to sign in
            </button>
            <button
              type="button"
              onClick={() => void handleResendOtp()}
              className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
            >
              Resend OTP
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          <GoogleAuthButton
            label="Continue with Google"
            onClick={() => void handleGoogleSignIn()}
            disabled={isSubmitting}
            isLoading={isGoogleLoading}
          />

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-border" />
            <span className="px-3 text-xs text-muted-foreground">
              or continue with email
            </span>
            <div className="flex-1 border-t border-border" />
          </div>

          <form onSubmit={submitCredentials} className="space-y-4">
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

            {!useOtpLogin && (
              <div className="space-y-1.5">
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
                    autoComplete="current-password"
                    placeholder="Minimum 8 characters"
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
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setUseOtpLogin((prev) => !prev);
                  setError("");
                }}
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {useOtpLogin
                  ? "Use password instead"
                  : "Sign in with email OTP instead"}
              </button>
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
              disabled={isSubmitting || isGoogleLoading}
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {useOtpLogin ? "Sending OTP..." : "Signing in..."}
                </>
              ) : (
                <>
                  {useOtpLogin ? "Send OTP code" : "Continue"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <p className="pt-2 text-center text-[13px] text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                href="/sign-up"
                className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-75"
              >
                Create one
              </Link>
            </p>
          </form>
        </div>
      )}
    </AuthShell>
  );
}
