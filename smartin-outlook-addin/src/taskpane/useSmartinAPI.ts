import { useState } from "react";
import { ExtractedEmail } from "./useEmailExtract";

export interface SmartinResponse {
  classification: string; // e.g. "reagent_order_request"
  summary: string;
  actions: SmartinAction[];
  warnings: string[];
  draft_reply?: string;
}

export interface SmartinAction {
  type: string; // e.g. "check_inventory", "draft_ethics_amendment"
  label: string;
  payload: Record<string, unknown>;
  status: "pending" | "complete" | "requires_review";
}

export function useSmartinAPI(apiKey: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SmartinResponse | null>(null);

  const send = async (email: ExtractedEmail, labContext?: Record<string, string>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("https://smartinapi.mckenzian.com/v1/ingest/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          email,
          lab_context: labContext ?? {},
          source: "outlook_addin",
          version: "1.0.0",
        }),
      });

      if (!response.ok) {
        let errMessage = "Smartin returned an error";
        try {
          const err = await response.json();
          errMessage = err.detail ?? errMessage;
        } catch {
          // If response is not JSON
        }
        throw new Error(errMessage);
      }

      const data: SmartinResponse = await response.json();
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return { send, loading, error, result };
}
