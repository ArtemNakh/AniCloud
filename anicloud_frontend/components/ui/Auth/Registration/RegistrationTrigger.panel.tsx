"use client";

import { useState } from "react";
import { type RegisterApiResponse } from "./Registration.schema";
import { RegistrationForm } from "./RegistrationForm";
import { RegistrationModal } from "./RegistrationModal";

interface RegistrationTriggerPanelProps {
  onSuccess?: (data: RegisterApiResponse) => void;
  endpoint?: string;
}

export default function RegistrationTriggerPanel({
  onSuccess,
  endpoint = "/api/auth/register",
}: RegistrationTriggerPanelProps) {
  const [registerOpen, setRegisterOpen] = useState(false);

  const handleSuccess = (data: RegisterApiResponse) => {
    setRegisterOpen(false);
    onSuccess?.(data);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setRegisterOpen(true)}
        className="rounded-xl bg-[#00af5e] px-4 py-1.5 text-sm font-medium text-white transition hover:bg-[#009a65]"
      >
        Sign up
      </button>

      <RegistrationModal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Create account"
      >
        <RegistrationForm endpoint={endpoint} onSuccess={handleSuccess} />
      </RegistrationModal>
    </>
  );
}
