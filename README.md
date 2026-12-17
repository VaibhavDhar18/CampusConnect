# Campus-Connect

A modern, full-stack **student campus portal** designed to digitize and streamline campus interactions between students, faculty, and administration. The platform provides a centralized hub for academic resources, committee information, a personal calendar and timetable, faculty contacts, career listings, and lost & found services - all wrapped in an intuitive, responsive interface.

**Campus Connect** eliminates traditional paper-based processes by offering digital solutions for campus communication, resource sharing, and student services. Students can access academic materials, track campus events, report lost items, and stay connected with campus life through a unified dashboard.

**Technology Stack:**
- **Frontend:** React.js with React Router, Tailwind CSS, Axios
- **Backend:** Node.js, Express.js 
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT (JSON Web Tokens) checked on every API request, bcrypt password hashing, Zod validation
- **Cloud Database:** MongoDB Atlas
- **Additional:** CORS, dotenv, Nodemailer (password-reset emails), express-rate-limit
- **Testing:** Node's built-in test runner, Supertest, mongodb-memory-server

---

## Features

### 🏠 Dashboard & Navigation
- Clean, modern sidebar navigation with intuitive icons
- Responsive design with Tailwind CSS
- Blog section with campus updates and academic tips
- Search box that jumps to any page or blog by name or keyword

### 📚 Digital Book Shelf
- Academic resource library featuring textbooks
- Categories: Linear Algebra, Cryptography, Operating Systems, Algorithm Design
- "Reading Now" card for the current book
- Quick access links to digital books and PYQ (Previous Year Questions)

### 🔍 Lost & Found Portal
- Community-driven lost and found board, saved in MongoDB
- Photo upload (up to 1 MB) for lost and found items
- Posts show the poster's name from their account; share contact details in the message
- Separate "LOST" and "FOUND" sections; you can delete your own posts
- Search posts by message or poster name

### 🔐 Secure Authentication
- Passwords hashed with bcrypt before they are stored
- JWT issued at login (valid 1 day), sent with every request and checked by the server
- Pages redirect to sign-in when you are logged out; Logout in the sidebar
- Email validation and password strength requirements (Zod on the server, checks in the form)
- Forgot password: a one-time reset link is emailed (Gmail SMTP with an App Password via Nodemailer)
  - The reply never reveals whether an email has an account
  - Only a SHA-256 hash of the reset token is stored; the link expires in 15 minutes and works once
  - At most 5 reset requests per 15 minutes from one address
  - Resetting a password logs out every older session

### 📅 Campus Management
- Committee information
- Calendar with tasks saved to your account

### 🗓️ Timetable
- Your own weekly class timetable (Mon–Sat, six periods), editable and saved to your account

### 📇 Contacts
- Searchable directory of faculty and campus offices (search by name, department or role)

### 💼 Career
- Internship and placement listings with a filter by type
- Bookmark listings and see them in a Saved tab

### Backend structure
```
src/backend/
  server.js            starts the server (npm run server)
  config.js            reads settings from .env and refuses unsafe ones
  mailer.js            sends password-reset emails (or prints the link when email isn't set up)
  app.js               Express app; every feature route is mounted behind requireAuth
  middleware/auth.js   requireAuth: checks the "Authorization: Bearer <token>" header
  models/              Mongoose schemas (User, LostItem, Task, Timetable, Contact, Opportunity)
  routes/              one file per feature
  seed.js              sample contacts, listings and Lost & Found posts for an empty database
  tests/               API tests
```

---

## Screenshots

*Taken from the running app with sample data.*

### 1. Login
![Login Page](images/login.png)
*Email and password login, with a working "Forgot Password?" link*

### 2. Forgot password
![Forgot Password](images/forgot-password.png)
*Sends a one-time reset link by email*

### 3. Dashboard
![Dashboard](images/dashboard.png)
*Every section shares this layout: sidebar on the left; search bar and page on the right*

### 4. Site search
![Site search](images/search.png)
*Type a page or topic (e.g. "intern") and jump straight to it*

### 5. Digital Library
![Book Shelf](images/bookshelf.png)
*Book shelf with the current read and quick links to books and PYQs*

### 6. Lost & Found
![Lost and Found](images/lostandfound.png)
*Lost and found board with photo upload and post search*

### 7. Calendar
![Calendar](images/calendar.png)
*Tasks added to each day are saved to your account*

### 8. Timetable
![Timetable](images/timetable.png)
*Your weekly class timetable, editable and saved to your account*

### 9. Contacts
![Contacts](images/contacts.png)
*Searchable faculty and campus office directory*

### 10. Career
![Career](images/career.png)
*Internship and placement listings with bookmarks*

---

## Installation & Setup

### Prerequisites
- Node.js 20.19 or newer
- MongoDB Atlas account (optional: see "Try it without Atlas")
- Git

### Setup

```bash
git clone https://github.com/VaibhavDhar18/CampusConnect.git
cd CampusConnect
npm install
```

Copy `src/backend/.env.example` to `src/backend/.env` and fill it in:

```
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=a_random_string_of_at_least_32_characters
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
SMTP_USER=your.project.address@gmail.com
SMTP_PASS=your 16 character app password
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The server refuses to start if `MONGODB_URI` is missing or `JWT_SECRET` is shorter than 32 characters.
`.env` is in `.gitignore`, so it is never committed.

### Password-reset emails (Gmail)

1. Use a Gmail account for the project (a separate one is best).
2. Turn on **2-Step Verification** in that Google Account (Security settings).
3. Create an **App Password** (Google Account > Security > App passwords) and copy the 16-character code.
4. Put the Gmail address in `SMTP_USER` and the App Password in `SMTP_PASS` in `src/backend/.env`, then restart the server.

When the server starts it prints `Password reset emails: sending as ...` and logs in to Gmail to check the
App Password. Without `SMTP_USER`/`SMTP_PASS`, reset links are printed in the server terminal instead,
so the feature still works offline. Other providers work too: set `SMTP_HOST`, `SMTP_PORT` and `MAIL_FROM`.

**Upgrading an existing database:** accounts created before passwords were hashed can't log in until you run this once:

```bash
npm run migrate:passwords
```

It replaces each stored plain-text password with its bcrypt hash and skips passwords that are already hashed.

### Run

In two terminals:

```bash
npm run server   # API on http://localhost:3001
npm run dev      # app on http://localhost:5173
```

### Try it without Atlas

```bash
npm run server:memory
```

Starts the API on a temporary in-memory MongoDB with sample data. Everything is lost when you stop it.

### Tests

```bash
npm run test:server
```

Runs the API tests against an in-memory MongoDB (the first run downloads a MongoDB binary).
