"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

declare global {
  interface Window {
    SwaggerUIBundle?: (config: Record<string, unknown>) => void;
  }
}

export default function SwaggerDocsPage() {
  useEffect(() => {
    const cssId = "swagger-ui-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui.css";
      document.head.appendChild(link);
    }

    const initSwagger = () => {
      if (window.SwaggerUIBundle) {
        window.SwaggerUIBundle({
          url: "/api/docs/openapi.json",
          dom_id: "#swagger-ui-root",
          deepLinking: true,
          persistAuthorization: true,
        });
      }
    };

    const scriptId = "swagger-ui-script";
    const existing = document.getElementById(scriptId);
    if (existing && window.SwaggerUIBundle) {
      initSwagger();
      return;
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui-bundle.js";
    script.async = true;
    script.onload = initSwagger;
    document.body.appendChild(script);
  }, []);

  return (
    <div className="min-h-screen bg-[#f4f3ef]">
      <header className="border-b border-[#eae8e1] bg-[#faf9f6]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Image
              src="/images/studentos-logo.png"
              alt="StudentOS logo"
              width={36}
              height={36}
              className="h-9 w-9 rounded-full object-cover shadow-[0_2px_6px_rgba(28,29,31,0.08)]"
            />
            <div>
              <h1 className="text-[15px] font-semibold text-[#1c1d1f]">
                StudentOS API Documentation
              </h1>
              <p className="text-[12px] text-[#75787c]">
                OpenAPI 3.0.3 Interactive Reference
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="/api/docs/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#eae8e1] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#1c1d1f] hover:bg-[#faf9f6]"
            >
              OpenAPI JSON
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d6b52] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#165541]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to App
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="rounded-2xl border border-[#eae8e1] bg-white p-4 sm:p-6 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)]">
          <div id="swagger-ui-root" />
        </div>
      </main>
    </div>
  );
}
