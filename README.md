# Smartin: Smart Lab Tech Assistant

Smartin is an MVP AI-powered Lab Technician and Assistant built to automate administrative busywork for a Principal Investigator (PI) running a biomedical sciences research laboratory.

## Project Structure

- `backend/`: FastAPI application using SQLite to store emails, action items, and inventory, and Claude (Anthropic API) for categorization and task extraction.
- `frontend/`: React + Vite client using Vanilla CSS for a premium, custom-styled dark theme dashboard.

## Key Features

1. **Email Triage & Folders**: Automatically categorizes incoming emails into:
   - 🚨 **Urgent**
   - ⚙️ **Admin Busywork** (schedulable, orderable, forms)
   - 📌 **Important**
   - 📥 **Other**
   - 🗑️ **Junk**
2. **One-Click Action Approval**: Extracts procurement orders, scheduling links/requests, and onboarding forms, presenting a structured task card with draft replies or logs for one-click approval.
3. **Lab Procurement Log**: An auto-updating inventory table tracking approved lab orders (ThermoFisher, Sigma, etc.).
4. **Wise Advisor Chat**: A dedicated chat assistant prompted to act as the "wisest lab tech in the world" to help with NIH grants, safety protocols, and lab budgeting.

## Setup Instructions

### Backend Setup
1. Open a terminal and navigate to `backend/`.
2. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file in `backend/` and add your API key:
   ```env
   ANTHROPIC_API_KEY=your_key_here
   ```
5. Run the server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

### Frontend Setup
1. Navigate to `frontend/`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Access the web app at `http://localhost:5173`.
