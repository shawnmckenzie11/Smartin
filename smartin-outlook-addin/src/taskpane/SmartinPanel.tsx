import * as React from "react";
import { useState } from "react";
import { useEmailExtract } from "./useEmailExtract";
import { useSmartinAPI } from "./useSmartinAPI";

const CLASSIFICATION_COLORS: Record<string, string> = {
  reagent_order_request: "#00C48C",
  ethics_amendment: "#F5A623",
  equipment_scheduling: "#4A90E2",
  vendor_negotiation: "#9B59B6",
  general_inquiry: "#95A5A6",
};

export function SmartinPanel() {
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem("smartin_api_key") ?? ""
  );
  const [showKeyInput, setShowKeyInput] = useState(!apiKey);
  const { extract } = useEmailExtract();
  const { send, loading, error, result } = useSmartinAPI(apiKey);

  const handleSaveKey = (key: string) => {
    localStorage.setItem("smartin_api_key", key);
    setApiKey(key);
    setShowKeyInput(false);
  };

  const handleSend = async () => {
    try {
      const email = await extract();
      await send(email);
    } catch (e: any) {
      console.error(e);
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <span style={styles.logo}>⬡ SMARTIN</span>
        <span style={styles.tagline}>Smart Lab Tech Assistant</span>
      </header>
      
      {showKeyInput ? (
        <KeySetup onSave={handleSaveKey} />
      ) : (
        <>
          <button
            style={loading ? styles.buttonLoading : styles.button}
            onClick={handleSend}
            disabled={loading}
          >
            {loading ? "Processing..." : "Send to Smartin"}
          </button>
          
          {error && <div style={styles.error}>{error}</div>}
          
          {result && (
            <div style={styles.resultContainer}>
              <div
                style={{
                  ...styles.badge,
                  backgroundColor:
                    CLASSIFICATION_COLORS[result.classification] ?? "#95A5A6",
                }}
              >
                {result.classification.replace(/_/g, " ").toUpperCase()}
              </div>
              <p style={styles.summary}>{result.summary}</p>
              
              {result.warnings.length > 0 && (
                <div style={styles.warningBox}>
                  {result.warnings.map((w, i) => (
                    <p key={i} style={styles.warningText}>⚠ {w}</p>
                  ))}
                </div>
              )}
              
              {result.actions.map((action, i) => (
                <div key={i} style={styles.actionCard}>
                  <span style={styles.actionLabel}>{action.label}</span>
                  <span
                    style={{
                      ...styles.actionStatus,
                      color: action.status === "complete" ? "#00C48C" : "#F5A623",
                    }}
                  >
                    {action.status.replace(/_/g, " ").toUpperCase()}
                  </span>
                </div>
              ))}
              
              {result.draft_reply && (
                <div style={styles.draftBox}>
                  <p style={styles.draftLabel}>DRAFT REPLY</p>
                  <p style={styles.draftText}>{result.draft_reply}</p>
                  <button 
                    style={styles.copyButton} 
                    onClick={() => navigator.clipboard.writeText(result.draft_reply!)}
                  >
                    Copy to clipboard
                  </button>
                </div>
              )}
            </div>
          )}
          
          <button 
            style={styles.settingsLink} 
            onClick={() => setShowKeyInput(true)}
          >
            Settings
          </button>
        </>
      )}
    </div>
  );
}

function KeySetup({ onSave }: { onSave: (key: string) => void }) {
  const [val, setVal] = useState("");
  return (
    <div style={styles.keySetup}>
      <p style={styles.keyInstructions}>
        Paste your Smartin API key to connect. Find it at smartinapp.mckenzian.com/settings.
      </p>
      <input
        style={styles.keyInput}
        type="password"
        placeholder="sk-smartin-..."
        value={val}
        onChange={(e) => setVal(e.target.value)}
      />
      <button style={styles.button} onClick={() => onSave(val)}>
        Connect
      </button>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    backgroundColor: "#0D1B2A",
    minHeight: "100vh",
    padding: "20px 16px",
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    color: "#E8EDF2",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  header: { 
    display: "flex", 
    flexDirection: "column", 
    gap: "2px", 
    marginBottom: "8px" 
  },
  logo: { 
    fontFamily: "'JetBrains Mono', monospace", 
    fontSize: "16px", 
    fontWeight: "bold",
    letterSpacing: "0.05em",
    color: "#00C48C"
  },
  tagline: { 
    fontSize: "11px", 
    color: "#5B7A99", 
    letterSpacing: "0.04em" 
  },
  button: {
    backgroundColor: "#00C48C", 
    color: "#0D1B2A", 
    border: "none",
    borderRadius: "6px", 
    padding: "12px", 
    fontSize: "14px",
    fontWeight: 700, 
    cursor: "pointer", 
    letterSpacing: "0.03em",
    textAlign: "center"
  },
  buttonLoading: {
    backgroundColor: "#1A3A52", 
    color: "#5B7A99", 
    border: "none",
    borderRadius: "6px", 
    padding: "12px", 
    fontSize: "14px", 
    cursor: "not-allowed",
    textAlign: "center"
  },
  error: { 
    backgroundColor: "#3D1A1A", 
    color: "#FF6B6B", 
    padding: "10px 12px",
    borderRadius: "6px",
    fontSize: "13px"
  },
  resultContainer: { 
    display: "flex", 
    flexDirection: "column", 
    gap: "12px" 
  },
  badge: {
    alignSelf: "flex-start", 
    padding: "4px 10px", 
    borderRadius: "4px",
    fontSize: "11px", 
    fontWeight: 700, 
    fontFamily: "'JetBrains Mono', monospace",
    letterSpacing: "0.08em", 
    color: "#0D1B2A",
  },
  summary: { 
    fontSize: "13px", 
    color: "#C8D8E8", 
    lineHeight: 1.5, 
    margin: 0 
  },
  warningBox: { 
    backgroundColor: "#2A1F0D", 
    borderLeft: "3px solid #F5A623", 
    padding: "10px 12px",
    borderRadius: "4px"
  },
  warningText: { 
    margin: 0, 
    fontSize: "12px", 
    color: "#F5A623",
    lineHeight: 1.4
  },
  actionCard: {
    display: "flex", 
    justifyContent: "space-between", 
    alignItems: "center",
    backgroundColor: "#112233", 
    padding: "10px 12px", 
    borderRadius: "6px",
  },
  actionLabel: { 
    fontSize: "12px", 
    color: "#C8D8E8" 
  },
  actionStatus: { 
    fontSize: "11px", 
    fontFamily: "'JetBrains Mono', monospace",
  },
  draftBox: { 
    backgroundColor: "#0A2A1F", 
    border: "1px solid #00C48C22", 
    borderRadius: "6px",
    padding: "12px",
    display: "flex",
    flexDirection: "column",
    gap: "8px"
  },
  draftLabel: { 
    margin: 0, 
    fontSize: "10px", 
    color: "#00C48C", 
    fontFamily: "'JetBrains Mono', monospace"
  },
  draftText: { 
    margin: 0, 
    fontSize: "12px", 
    color: "#B8CCD8", 
    lineHeight: 1.6 
  },
  copyButton: { 
    alignSelf: "flex-end", 
    backgroundColor: "transparent", 
    border: "1px solid #00C48C55",
    color: "#00C48C",
    borderRadius: "4px",
    padding: "4px 8px",
    fontSize: "11px",
    cursor: "pointer"
  },
  keySetup: { 
    display: "flex", 
    flexDirection: "column", 
    gap: "12px" 
  },
  keyInstructions: { 
    fontSize: "13px", 
    color: "#7A9AB5", 
    lineHeight: 1.5, 
    margin: 0 
  },
  keyInput: { 
    backgroundColor: "#112233", 
    border: "1px solid #1E3A52", 
    borderRadius: "6px",
    padding: "10px",
    color: "white",
    fontSize: "13px",
    outline: "none"
  },
  settingsLink: { 
    background: "none", 
    border: "none", 
    color: "#3A5A72", 
    fontSize: "12px",
    cursor: "pointer",
    alignSelf: "flex-start",
    marginTop: "8px"
  }
};
