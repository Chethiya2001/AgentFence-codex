"use client";
import type { ButtonHTMLAttributes } from "react";

/** Submit button that asks for confirmation before the form is submitted. */
export function ConfirmButton({ confirm, onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { confirm: string }) {
  return (
    <button
      type="submit"
      {...props}
      onClick={(event) => {
        if (!window.confirm(confirm)) event.preventDefault();
        else onClick?.(event);
      }}
    />
  );
}
