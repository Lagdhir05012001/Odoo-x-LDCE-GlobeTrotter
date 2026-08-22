# Odoo-x-LDCE-GlobeTrotter

# ⚙️ Installation & Run Setup

## 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Odoo-x-LDCE-GlobeTrotter
```

---

## 2. Backend Setup

Open a terminal:

```bash
cd backend
npm install
npm run dev
```

---

## 3. Frontend Setup

Open a **new terminal**:

```bash
cd frontend
npm install
npm run dev
```

---

## 4. Run the Project

You need to keep **both terminals running**.

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend and backend will run on their respective development ports configured in the project.

---

## 🔑 Environment Variables

If the project requires environment variables, create:

### Backend

```text
backend/.env
```

### Frontend

```text
frontend/.env
```

Add the required project configuration/API keys to the respective `.env` files.

> ⚠️ Never commit `.env` files or secret keys to GitHub.
