"use client";

import { useState } from "react";
import { LoginForm } from "./LoginForm";
import { LoginModal } from "./LoginModal";

export default function LoginTriggerPanel() {
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setLoginOpen(true)}
        className="px-4 py-1.5 rounded-xl border border-white/20 text-sm font-medium text-amber-50 transition hover:border-amber-200/50 hover:bg-white/10"
      >
        Log in
      </button>

      <LoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        title="Log in"
      >
        <LoginForm onSuccess={() => setLoginOpen(false)} />
      </LoginModal>
    </>
  );
}