# NovaCart — MERN Stack Mini E-Commerce with AI Store Assistant

A full-stack MERN (MongoDB, Express.js, React, Node.js) mini e-commerce application featuring role-based JWT authentication, an Admin Dashboard with Excel/CSV bulk product upload, shopping cart and checkout flow, and an OpenAI-powered Store Assistant that queries live MongoDB data without hallucinating products.

## Features Implemented

### 1. Authentication & Role-Based Access Control (RBAC)
- **Customer & Admin roles** with `bcryptjs` password hashing and JWT authentication.
- **Backend RBAC middleware** (`protect`, `optionalAuth`, `authorize('admin')`).
- **Frontend `ProtectedRoute`** guarding customer checkout/orders and admin routes.

### 2. Customer Storefront, Cart & Checkout
- Responsive product catalog with search, category filter, and price/name sorting.
- Product detail page with stock availability and quantity selection.
- Persistent shopping cart (add, increment/decrement, remove, running total).
- Checkout flow with shipping address form, simulated payment processing, server-side stock validation/decrement, and order confirmation.
- Customer Order History page.

### 3. Admin Dashboard
- **Product Management**: Tabular inventory view, Add/Edit product modal (supports Image URL or file upload), and Delete with confirmation.
- **Bulk Product Upload**: Upload `.xlsx` or `.csv` files (`name, price, description, category, stock, imageUrl`), validate every row, save valid entries even on partial failure, and display row-by-row success/failure reports.
- **Order Management**: View all customer orders and update order status (`processing`, `shipped`, `delivered`, `cancelled`).

### 4. AI-Powered Store Assistant (OpenAI + MongoDB)
- Floating bottom-right chat widget with expandable window, typing indicator, conversation history, and error handling.
- **2-Step Grounded Pipeline**:
  1. OpenAI classifies user intent and extracts entities (`productName`, `category`, `minPrice`, `maxPrice`).
  2. Backend executes real Mongoose queries against `Products` and `Orders` (with authentication check for `order_status`), then passes only verified database results to OpenAI to format the response.
- Handles all required edge cases: empty/gibberish input, product not found, out-of-stock, ambiguous multi-match queries, unauthenticated order queries, rate limiting, and graceful fallback if OpenAI is unavailable.

---

## Technology Stack
- **Frontend**: React 18, Vite, React Router v6, Axios, Lucide React
- **Backend**: Node.js, Express.js, Mongoose, Zod, Multer, SheetJS (`xlsx`), Helmet, `express-rate-limit`
- **Database**: MongoDB Atlas
- **AI Service**: OpenRouter (OpenAI-compatible SDK, `openai/gpt-4o-mini` by default; also supports direct OpenAI)

---

## Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and fill in your values:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Backend server port | `5000` |
| `NODE_ENV` | Environment mode | `development` |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Secret key for signing JWTs | `your_long_random_secret` |
| `JWT_EXPIRES_IN` | Token expiration | `7d` |
| `OPENROUTER_API_KEY` | OpenRouter API key (recommended) | `sk-or-v1-...` |
| `OPENROUTER_MODEL` | OpenRouter model ID | `openai/gpt-4o-mini` |
| `OPENROUTER_BASE_URL` | OpenRouter API base URL | `https://openrouter.ai/api/v1` |
| `OPENAI_API_KEY` | Optional direct OpenAI API key (if not using OpenRouter) | `sk-...` |
| `CLIENT_URL` | Frontend origin for CORS | `http://localhost:5173` |
| `ADMIN_EMAIL` | Seeded admin email | `admin@store.com` |
| `ADMIN_PASSWORD` | Seeded admin password | `AdminPassword123!` |
| `ADMIN_NAME` | Seeded admin display name | `Store Admin` |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment & Seed Database
Create `backend/.env` and `frontend/.env` from the `.env.example` files, then seed the Admin user and sample products:
```bash
cd backend
npm run seed
```

### 3. Start Backend & Frontend
In two terminals:
```bash
# Terminal 1 (Backend)
cd backend
npm run dev
```
```bash
# Terminal 2 (Frontend)
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Run Unit Tests
```bash
cd backend
npm test
```

---

## Test Credentials (Admin Account)
- **Email**: `admin@store.com`
- **Password**: `AdminPassword123!`

*(Customers can self-register on `/register`.)*

---

## Key Design Decisions & Assumptions
1. **Cart Persistence (`localStorage` + React Context)**: Chosen for instant UI responsiveness and zero DB writes for anonymous browsing, while server-side checkout (`POST /api/orders`) re-fetches product prices and stock from MongoDB to prevent price tampering.
2. **Zero-Hallucination AI Architecture**: Instead of letting the LLM answer freely, the backend separates intent extraction from database querying and only feeds verified Mongoose results into the final response prompt.
3. **Partial-Failure Bulk Upload**: Rows are validated individually before insertion, and `Product.insertMany(..., { ordered: false })` ensures valid rows are persisted even when invalid rows fail.
