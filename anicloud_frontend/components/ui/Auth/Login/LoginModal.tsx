"use client";

import { type ReactNode, useEffect } from "react";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function LoginModal({
  isOpen,
  onClose,
  title = "Log in",
  children,
}: LoginModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-[#171d29]"
      >
        <div className="relative w-full my-5 flex items-center justify-center">
          <h2 id="login-modal-title">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="absolute right-5 shrink-0 cursor-pointer p-1 text-xl text-slate-400 transition hover:text-white"
          >
            ✕
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}