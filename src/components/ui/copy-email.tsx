"use client";

import { useState } from "react";
import { site } from "@/lib/site";

export default function CopyEmail() {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setState("done");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2200);
  };
  return (
    <button type="button" className="link" onClick={copy}>
      <span aria-live="polite">
        {state === "done" ? "Copied" : state === "failed" ? "Couldn’t copy, select it above" : "Copy email address"}
      </span>
    </button>
  );
}
