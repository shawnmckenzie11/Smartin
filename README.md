# Smartin: Smart Lab Tech Assistant

Smartin is a cross-client email plugin suite designed to automate administrative lab tasks for Principal Investigators (PIs) and lab members in biomedical research laboratories.

## Project Structure

This monorepo is structured into three main directories:
1. **`smartin-outlook-addin/`** [Phase 1: Complete]: React + TypeScript + Webpack taskpane add-in utilizing `Office.js`.
2. **`smartin-gmail-addon/`** [Phase 2: Deferred]: Google Apps Script add-on stubs.
3. **`smartin-backend/`** [Phase 1: Complete]: FastAPI ingestion server with persistent SQLite checking, ready for deployment on Fly.io.

---

## 🚀 Phase 1 Installation & Setup

### 1. Outlook Add-in Setup (`smartin-outlook-addin`)
1. Navigate to the Outlook add-in directory:
   ```bash
   cd smartin-outlook-addin
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Compile the React and TypeScript static bundles:
   ```bash
   npm run build
   ```
   *The built assets will reside in the `dist` directory, ready to be hosted at `https://smartinplugin.mckenzian.com`.*

### 2. FastAPI Backend Ingest Setup (`smartin-backend`)
1. Navigate to the backend directory:
   ```bash
   cd smartin-backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install required dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file and configure your API key (leave blank to run in mock mode):
   ```env
   ANTHROPIC_API_KEY=sk-ant-your-api-key
   ```
5. Run the unit test suite:
   ```bash
   PYTHONPATH=. venv/bin/pytest tests/
   ```
6. Spin up the server locally:
   ```bash
   venv/bin/uvicorn main:app --reload --port 8000
   ```
   *The server runs locally at `http://localhost:8000` and receives incoming payloads from the add-in.*

---

## 🔒 For IT Security Reviewers

### What this plugin does NOT do
*   ❌ **No Full Mailbox Access**: It does not request access to the user's full mailbox.
*   ❌ **No Credential Storage**: It does not store or transmit email credentials (username, password) or OAuth refresh tokens.
*   ❌ **No Bulk Operations**: It does not sync, index, or archive emails in bulk.
*   ❌ **No Passive Background Logic**: It does not install background processes, listeners, or mailbox forwarding rules.

### What this plugin DOES do
*   ✅ **Explicit User Action**: It reads ONLY the single email the user currently has open when they click the "Send to Smartin" button.
*   ✅ **Secure Outbound POST**: It sends that single email's text content over HTTPS to `https://smartinapi.mckenzian.com`.
*   ✅ **Bearer Token Auth**: It authenticates using the user's own Smartin API key (Bearer token), never credentials.
*   ✅ **Transient Processing**: The email content is processed by Claude for classification/extraction and immediately discarded. Smartin only persists extracted structured variables.

### Outlook Add-in: Permission Level
The manifest declares `<Permissions>ReadItem</Permissions>` — the lowest possible Office.js permission level. It restricts access strictly to the currently open item.

### Gmail Add-on: OAuth Scope (Deferred to Phase 2)
The only scope requested in Apps Script is `https://www.googleapis.com/auth/gmail.addons.current.message.readonly`, limiting access to the selected message.

### Data in Transit
All communications are encrypted using TLS 1.2+ to `smartinapi.mckenzian.com`.

### Data at Rest
Email body texts are processed transiently and discarded; only structured data output is written to the persistent database.
