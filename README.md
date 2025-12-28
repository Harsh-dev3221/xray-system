# X-Ray Debugging System

> **Decision Observability for AI Pipelines**  
> See not just *what* happened, but *why* decisions were made.

---

## 🎯 What is X-Ray?

X-Ray is a transparency layer for debugging multi-step, non-deterministic decision pipelines. Unlike traditional tracing that only logs events, X-Ray captures the **reasoning** behind each decision point.

| Traditional Tracing | X-Ray |
|---------------------|-------|
| "Step completed" | "Step completed because..." |
| "Candidate rejected" | "Candidate rejected: $8.99 < $12.50 minimum price" |
| Logs what happened | Explains **why** it happened |

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open dashboard
open http://localhost:3000
```

---

## 📦 Project Structure

```
xray-system/
├── lib/
│   ├── xray/                    # Core SDK
│   │   ├── xray.ts              # Main facade class
│   │   ├── trace.ts             # Trace management
│   │   ├── step.ts              # Step with evaluations
│   │   ├── types.ts             # TypeScript interfaces
│   │   └── storage/
│   │       └── memory.ts        # In-memory storage adapter
│   │
│   └── demo/                    # Demo application
│       ├── mock-data.ts         # 15 sample products
│       └── competitor-pipeline.ts  # 5-step demo pipeline
│
├── app/                         # Next.js Dashboard
│   ├── page.tsx                 # Home page (trace list)
│   ├── globals.css              # Design system
│   ├── trace/
│   │   └── [id]/
│   │       └── page.tsx         # Trace detail view
│   └── api/
│       ├── traces/              # Trace CRUD endpoints
│       │   ├── route.ts         # GET all, POST new
│       │   └── [id]/
│       │       └── route.ts     # GET single trace
│       └── what-if/
│           └── route.ts         # What-If analysis endpoint
│
└── README.md
```

---

## 🔧 X-Ray SDK

### Core Classes

#### `XRay` — Main Entry Point
```typescript
import { getXRay } from '@/lib/xray';

const xray = getXRay();
const trace = xray.startTrace('my-pipeline', {
  metadata: { userId: '123' }
});
```

#### `Trace` — Pipeline Execution Record
```typescript
// Create steps within a trace
const step = trace.step('filter_candidates', {
  type: 'filter',
  input: { summary: '50 candidates', data: {...} }
});

// End the trace
trace.end();
xray.saveTrace(trace);
```

#### `Step` — Individual Decision Point
```typescript
// Set output and reasoning
step.setOutput({ summary: '8 passed', data: {...} });
step.setReasoning('Applied 4 filters to narrow candidates');

// Evaluate candidates with detailed results
step.evaluate('product-123', 'HydroFlask 32oz', {
  qualified: true,
  filterResults: {
    price_range: { 
      passed: true, 
      detail: '$34.99 within $12.50-$50.00 range' 
    },
    min_rating: { 
      passed: true, 
      detail: '4.5★ ≥ 3.8★ threshold' 
    }
  },
  metadata: { price: 34.99, rating: 4.5 }
});

step.end();
```

### Key Interfaces

```typescript
interface TraceData {
  id: string;
  name: string;
  status: 'running' | 'completed' | 'failed';
  startedAt: string;
  endedAt?: string;
  steps: StepData[];
  metadata?: Record<string, unknown>;
}

interface StepData {
  id: string;
  name: string;
  type: 'llm' | 'api' | 'filter' | 'rank' | 'transform';
  status: 'running' | 'completed' | 'failed';
  duration: number;
  input?: StepIO;
  output?: StepIO;
  reasoning?: string;
  evaluations?: CandidateEvaluation[];
  filtersApplied?: FilterConfig[];
}

interface CandidateEvaluation {
  id: string;
  label: string;
  qualified: boolean;
  score?: number;
  filterResults?: Record<string, FilterResult>;
  metadata?: Record<string, unknown>;
}

interface FilterResult {
  passed: boolean;
  detail: string;        // Human-readable explanation
  value?: unknown;       // Actual value
  threshold?: unknown;   // Expected threshold
}
```

---

## 🎬 Demo Pipeline: 5-Step Competitor Selection

The demo simulates an e-commerce competitor analysis system:

### Step 1: Keyword Generation (LLM)
```
Input:  Product title "Stainless Steel Water Bottle 32oz"
Output: ["stainless steel water bottle", "insulated bottle 32oz", ...]
Type:   LLM
```
Extracts search keywords from the product title using AI.

### Step 2: Candidate Search (API)
```
Input:  3 search keywords
Output: 15 candidate products
Type:   API
```
Searches the product catalog for potential competitors.

### Step 3: Apply Filters (Filter)
```
Input:  15 candidates
Output: 8 passed, 7 failed
Type:   Filter

Filters Applied:
├── Price Range: 0.5x - 2x of reference ($12.50 - $50.00)
├── Min Rating: 3.8★
├── Min Reviews: 100
└── Category Match: Must match reference category
```
Applies business rules to filter candidates.

### Step 4: LLM Relevance Evaluation (LLM)
```
Input:  8 filter-passed candidates
Output: 6 confirmed, 2 false positives removed
Type:   LLM
```
Uses AI to identify and remove false positives:
- Accessories (bottle brushes, lids)
- Replacement parts
- Non-competing items

### Step 5: Rank and Select (Rank)
```
Input:  6 confirmed competitors
Output: 1 selected winner
Type:   Rank

Scoring Formula:
├── Review Count: 50% weight
├── Rating: 30% weight
└── Price Proximity: 20% weight

Winner: HydroFlask 32oz (score: 0.87)
```
Scores and ranks candidates to select the best competitor.

---

## 🖥️ Dashboard UI Features

### Home Page (`/`)
- **Statistics Dashboard**: Total traces, success rate, avg steps
- **Feature Highlights**: Key capabilities at a glance
- **Trace List**: All pipeline executions with status
- **Run Demo Button**: Execute the 5-step pipeline instantly
- **Empty State**: Friendly prompt for new users

### Trace Detail Page (`/trace/[id]`)

#### Left Sidebar: Progress Tracker
- Clickable step navigation
- Active step highlighting
- Trace stats (duration, step count, status)

#### Center: Step Cards
Each step card shows:
- **Step Number & Name**: "01 Keyword Generation"
- **Duration**: Execution time in ms
- **Filters Applied**: Visual badges for filter steps
- **Reasoning**: Human-readable explanation
- **Candidate Results**: PASS/FAIL grid

#### Funnel Visualization
```
Keyword Generation  ████████████████  3 keywords
Candidate Search    ████████████████  15 found
Apply Filters       ██████████░░░░░░  8 passed
LLM Relevance       ████████░░░░░░░░  6 confirmed
Rank Select         ██░░░░░░░░░░░░░░  1 selected
```

#### Failure Attribution
```
Why candidates failed (7 disqualified):
├── Wrong Category: 3 (43%) ████████
├── Price Out of Range: 2 (29%) ██████
└── Low Reviews: 2 (29%) ██████
```

#### Clickable Filter Breakdown (Modal)
Click any candidate to see:
```
✗ Generic Water Bottle
├── ✗ Price: $8.99 < $12.50 minimum
├── ✗ Rating: 3.2★ < 3.8★ threshold
├── ✗ Reviews: 45 < 100 minimum
└── ✓ Category: Sports matches
```

#### Winner Highlight
```
🏆 SELECTED COMPETITOR
HydroFlask 32oz
$34.99  •  4.5★  •  8,932 reviews
```

#### Right Sidebar: What-If Analysis
- **Rating Slider**: Adjust minimum rating threshold
- **Reviews Slider**: Adjust minimum review count
- **Live Projection**: Real-time impact calculation
```
Current: 8 passed
Projected: 11 passed (+3 more would qualify)
```

#### Technical Details (Expandable)
- Raw JSON input/output for each step
- Formatted with syntax highlighting

---

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/traces` | GET | List all traces |
| `/api/traces` | POST | Run demo pipeline, create new trace |
| `/api/traces/[id]` | GET | Get single trace by ID |
| `/api/what-if` | GET | Get current filter config |
| `/api/what-if` | POST | Run What-If analysis with custom thresholds |

### What-If API Example
```typescript
POST /api/what-if
{
  "minRating": 3.2,
  "minReviews": 50
}

Response:
{
  "success": true,
  "passCount": 11,
  "failCount": 4,
  "qualified": [...]
}
```

---

## 🎨 Design Decisions

### 1. Hybrid Schema
- **Fixed structure** for dashboard consistency (TraceData, StepData)
- **Flexible data fields** for business logic (metadata, filterResults)

### 2. Reasoning First
Every step MUST include human-readable reasoning. This is what differentiates X-Ray from traditional tracing.

### 3. General Purpose SDK
The SDK is domain-agnostic. While the demo uses competitor selection, X-Ray works for any multi-step pipeline:
- Recommendation systems
- Loan approvals
- Search ranking
- AI agent workflows

### 4. Storage Abstraction
```typescript
interface StorageAdapter {
  save(trace: TraceData): void;
  get(id: string): TraceData | undefined;
  getAll(): TraceData[];
  clear(): void;
}
```
Currently uses in-memory storage. Easy to swap for Postgres, Redis, etc.

### 5. Real What-If Analysis
The What-If feature actually calls the API and recalculates — not fake frontend math.



## 🛠️ Tech Stack

- **Next.js 15** — App Router, Server Components
- **TypeScript** — Strict mode enabled
- **Pure CSS** — No Tailwind, custom design system
- **In-Memory Storage** — For demo purposes

---

## 📝 Example: Using X-Ray in Your Pipeline

```typescript
import { getXRay } from '@/lib/xray';

async function myPipeline(input: any) {
  const xray = getXRay();
  const trace = xray.startTrace('my-pipeline');

  try {
    // Step 1
    const step1 = trace.step('fetch_data', {
      type: 'api',
      input: { summary: 'Fetching user data', data: input }
    });
    const data = await fetchData(input);
    step1.setOutput({ summary: `Got ${data.length} records`, data });
    step1.setReasoning('Fetched from primary database');
    step1.end();

    // Step 2
    const step2 = trace.filterStep('apply_rules', {
      input: { summary: `${data.length} records to filter`, data },
      filters: [
        { name: 'status', rule: 'ACTIVE only', value: 'ACTIVE' }
      ]
    });
    
    for (const record of data) {
      step2.evaluate(record.id, record.name, {
        qualified: record.status === 'ACTIVE',
        filterResults: {
          status: {
            passed: record.status === 'ACTIVE',
            detail: `Status is ${record.status}`
          }
        }
      });
    }
    
    step2.setOutput({ summary: '...', data: filtered });
    step2.end();

    trace.end();
    xray.saveTrace(trace);
    
    return filtered;
  } catch (error) {
    trace.fail(error as Error);
    xray.saveTrace(trace);
    throw error;
  }
}
```

---

##  Author

Built by Harsh Patel 
---

*"X-Ray for your code = X-Ray for your body.  
See inside the decisions, not just the symptoms."*
