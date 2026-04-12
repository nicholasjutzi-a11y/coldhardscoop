"use client";

import { useActionState, useState } from "react";
import { signInAction, signUpAction } from "./actions";
import Link from "next/link";

export default function AuthPage() {
  const [tab, setTab] = useState<"signin" | "signup">("signin");

  const [signInState, signInDispatch, signInPending] = useActionState(
    signInAction,
    null
  );
  const [signUpState, signUpDispatch, signUpPending] = useActionState(
    signUpAction,
    null
  );

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          {/* Logo */}
          <div className="text-center mb-6">
            <Link href="/" className="text-xl font-bold text-blue-900">
              🍦 Cold Hard Scoop
            </Link>
          </div>

          {/* Tab toggle */}
          <div className="flex rounded-lg bg-gray-100 p-1 mb-6">
            <button
              onClick={() => setTab("signin")}
              className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                tab === "signin"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setTab("signup")}
              className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                tab === "signup"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Sign In form */}
          {tab === "signin" && (
            <form action={signInDispatch} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
              {signInState?.error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {signInState.error}
                </p>
              )}
              <button
                type="submit"
                disabled={signInPending}
                className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-gray-300
                           disabled:cursor-not-allowed text-white font-semibold py-2.5
                           rounded-lg transition-colors text-sm"
              >
                {signInPending ? "Signing in..." : "Sign In"}
              </button>
            </form>
          )}

          {/* Sign Up form */}
          {tab === "signup" && (
            <form action={signUpDispatch} className="space-y-4">
              {signUpState?.success ? (
                <div className="text-center py-4">
                  <p className="text-2xl mb-2">📬</p>
                  <p className="font-semibold text-gray-800">Check your email</p>
                  <p className="text-sm text-gray-500 mt-1">
                    We sent a confirmation link to your inbox. Click it to
                    activate your account.
                  </p>
                  <Link
                    href="/"
                    className="inline-block mt-4 text-sm text-blue-600 hover:text-blue-800"
                  >
                    ← Back to home
                  </Link>
                </div>
              ) : (
                <>
                  <p className="text-xs text-gray-500 -mt-2">
                    Your anonymous review history will be preserved.
                  </p>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                                 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password
                    </label>
                    <input
                      name="password"
                      type="password"
                      required
                      autoComplete="new-password"
                      minLength={8}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                                 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    <p className="text-xs text-gray-400 mt-1">Minimum 8 characters</p>
                  </div>
                  {signUpState?.error && (
                    <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {signUpState.error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={signUpPending}
                    className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-gray-300
                               disabled:cursor-not-allowed text-white font-semibold py-2.5
                               rounded-lg transition-colors text-sm"
                  >
                    {signUpPending ? "Creating account..." : "Create Account"}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
