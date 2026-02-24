/**
 * Gaugid plugin configuration schema and validation.
 */

// ============================================================================
// Types
// ============================================================================

export type GaugidConfig = {
  connectionToken: string;
  apiUrl: string;
  autoRecall: boolean;
  autoCapture: boolean;
  scopes: string[];
  captureConfidence: number;
};

// ============================================================================
// Defaults
// ============================================================================

const DEFAULT_API_URL = "https://api.gaugid.com";
const DEFAULT_SCOPES = ["a2p:preferences", "a2p:interests", "a2p:professional", "a2p:context.*"];
const DEFAULT_CAPTURE_CONFIDENCE = 0.7;

// ============================================================================
// Environment variable resolution
// ============================================================================

function resolveEnvVars(value: string): string {
  return value.replace(/\$\{(\w+)\}/g, (_match, name) => {
    return process.env[name] ?? "";
  });
}

// ============================================================================
// Config Schema
// ============================================================================

function assertAllowedKeys(obj: Record<string, unknown>, allowed: string[], label: string): void {
  const extra = Object.keys(obj).filter((k) => !allowed.includes(k));
  if (extra.length > 0) {
    throw new Error(`${label}: unknown keys: ${extra.join(", ")}`);
  }
}

export const gaugidConfigSchema = {
  parse(value: unknown): GaugidConfig {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("gaugid config required");
    }

    const cfg = value as Record<string, unknown>;
    assertAllowedKeys(
      cfg,
      ["connectionToken", "apiUrl", "autoRecall", "autoCapture", "scopes", "captureConfidence"],
      "gaugid config",
    );

    // Connection token is required
    if (typeof cfg.connectionToken !== "string" || !cfg.connectionToken) {
      throw new Error("gaugid: connectionToken is required");
    }

    const connectionToken = resolveEnvVars(cfg.connectionToken);
    if (!connectionToken) {
      throw new Error(
        "gaugid: connectionToken resolved to empty string. " +
          "Set GAUGID_CONNECTION_TOKEN or provide a literal token.",
      );
    }

    // Parse scopes from comma-separated string
    let scopes = DEFAULT_SCOPES;
    if (typeof cfg.scopes === "string" && cfg.scopes.trim()) {
      scopes = cfg.scopes
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }

    // Parse captureConfidence
    let captureConfidence = DEFAULT_CAPTURE_CONFIDENCE;
    if (typeof cfg.captureConfidence === "number") {
      if (cfg.captureConfidence < 0 || cfg.captureConfidence > 1) {
        throw new Error("gaugid: captureConfidence must be between 0 and 1");
      }
      captureConfidence = cfg.captureConfidence;
    }

    return {
      connectionToken,
      apiUrl:
        typeof cfg.apiUrl === "string" && cfg.apiUrl ? resolveEnvVars(cfg.apiUrl) : DEFAULT_API_URL,
      autoRecall: cfg.autoRecall !== false, // default: true
      autoCapture: cfg.autoCapture === true, // default: false
      scopes,
      captureConfidence,
    };
  },
};
