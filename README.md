# AI Claims Command Center

**AI-Powered Claims Triage & Settlement Support**

A hackathon MVP that demonstrates end-to-end intelligent insurance claims processing using machine learning, transparent priority scoring, and explainable AI.

---

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Start the Backend

```powershell
cd backend
pip install fastapi uvicorn scikit-learn pandas numpy joblib python-multipart python-dotenv
python main.py
```

The backend starts on **http://localhost:8000**

On first run, it automatically:
1. Loads the Kaggle insurance claims dataset
2. Trains a RandomForestClassifier (~5 seconds)
3. Saves the model for subsequent fast loads

### 2. Start the Frontend

```powershell
cd frontend
npm install
npm run dev
```

The frontend starts on **http://localhost:3000**

### 3. Optional: LLM Explanation

```powershell
cd backend
copy .env.example .env
# Edit .env and add your GROQ_API_KEY (free) or OPENAI_API_KEY
```

Without an API key, deterministic template-based explanations are used automatically.

---

## Demo Flow

1. **Dashboard** → See KPI cards and claims queue (sorted by priority)
2. **Claims Queue** → Browse all 1000 claims with filters
3. **Click a claim** → Open Claim Intelligence page
4. **Click "Analyze Claim"** → Runs AI analysis
5. **Review** → Risk score, priority score, risk signals, missing documents
6. **Settlement Support** → View recommended settlement range
7. **AI Explanation** → Read why the AI recommended this action
8. **Take Action** → Claim handler clicks one of the action buttons

---

## Architecture

```
Dataset (Kaggle: mexwell/insurance-claims)
  ↓
Preprocessing (services/preprocessing.py)
  - Cleans data, encodes categoricals
  - Trains RandomForestClassifier
  - Saves model artifacts
  ↓
FastAPI Backend (main.py)
  ├── /api/dashboard         → KPIs, charts data
  ├── /api/claims            → Paginated claims queue
  ├── /api/claims/{id}       → Claim detail
  ├── /api/claims/{id}/analyze → Full AI analysis
  ├── /api/claims/{id}/risk  → Risk score + signals
  ├── /api/claims/{id}/triage → Priority calculation
  ├── /api/claims/{id}/missing-documents → Evidence check
  ├── /api/claims/{id}/settlement → Settlement range
  ├── /api/claims/{id}/action → Human action update
  └── /api/model/metrics     → Model performance
  ↓
React Frontend (Vite + Tailwind)
  ├── Dashboard Page
  ├── Claims Queue Page
  ├── Claim Detail Page (AI assessment, explanation, actions)
  ├── Analytics Page
  └── Model Insights Page
```

---

## Dataset

**Source**: [Kaggle: mexwell/insurance-claims](https://www.kaggle.com/datasets/mexwell/insurance-claims)

**1000 automobile insurance claims with 40 columns including:**
- Customer demographics (age, occupation, education)
- Policy details (state, CSL, deductible, premium)
- Incident details (type, severity, location, vehicles)
- Claim amounts (total, vehicle, injury, property)
- `fraud_reported` target column (Y/N) — used for ML training

**Important notes:**
- The dataset does NOT contain document submission records. Document status is a synthetic business-rule layer clearly documented in `services/document_engine.py`
- Settlement amounts are derived via risk-adjusted ratios (documented in `services/settlement_engine.py`)

---

## AI/ML Pipeline

### Risk Model
- **Algorithm**: RandomForestClassifier (100 trees, max_depth=10, class_weight=balanced)
- **Features**: 17 categorical + 16 numerical features
- **Target**: `fraud_reported` (Y=1, N=0)
- **Train/Test**: 800/200 split
- **Typical performance**: ~77% accuracy, ~0.82 ROC AUC (note: imbalanced dataset)

### Priority Scoring (Transparent Formula)
```
Priority = 0.40 × Risk + 0.25 × Financial Impact + 0.20 × Urgency + 0.15 × Complexity
```
- **Risk**: ML model probability (0–100)
- **Financial Impact**: Claim amount percentile in dataset (0–100)
- **Urgency**: Derived from incident type + bodily injuries (business rule)
- **Complexity**: Derived from severity + vehicles + injuries (business rule)

### Classification
- HIGH: 70–100
- MEDIUM: 40–69
- LOW: 0–39

---

## Key Design Principles

1. **AI assists, humans decide** — All final decisions by claim handlers
2. **Explainable AI** — Every score has a transparent formula
3. **No fabricated data** — All stats from real dataset
4. **Clearly isolated synthetic layers** — Document status and settlement ratios clearly documented
5. **Graceful degradation** — Works without LLM API keys

---

## Project Structure

```
tcshack/
├── backend/
│   ├── main.py                    # FastAPI app
│   ├── .env.example               # API key template
│   ├── data/
│   │   └── processed/             # Cached processed CSV
│   ├── models/                    # Saved model artifacts
│   ├── services/
│   │   ├── preprocessing.py       # Data loading + ML training
│   │   ├── triage_engine.py       # Priority scoring
│   │   ├── risk_engine.py         # Risk signals
│   │   ├── document_engine.py     # Evidence check (business rules)
│   │   ├── settlement_engine.py   # Settlement support
│   │   └── explanation_service.py # LLM/deterministic explanation
│   └── routes/
│       ├── claims.py              # Claims API endpoints
│       └── dashboard.py           # Dashboard + model endpoints
└── frontend/
    └── src/
        ├── components/
        │   ├── shared.jsx          # Reusable UI components
        │   └── Sidebar.jsx         # Navigation
        ├── pages/
        │   ├── DashboardPage.jsx
        │   ├── ClaimsPage.jsx
        │   ├── ClaimDetailPage.jsx
        │   ├── AnalyticsPage.jsx
        │   └── ModelPage.jsx
        └── services/
            └── api.js              # API client
```
