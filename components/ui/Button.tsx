"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "ghost" | "danger" | "icon";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "ghost", className = "", ...rest },
  ref
) {
  const cls =
    variant === "primary"
      ? "btn btn-primary"
      : variant === "danger"
      ? "btn btn-danger"
      : variant === "icon"
      ? "btn-icon"
      : "btn btn-ghost";
  return <button ref={ref} className={`${cls} ${className}`.trim()} {...rest} />;
});
