# QuizMaster Intelligence – Smart Adaptive Quiz and Learning Assessment System
## Complete Implementation Plan

---

## 0. Pre-Architecture Analysis: Conflicts, Missing Requirements & Feasibility Check

Before designing the system, the following technical conflicts, gaps, and academic-feasibility constraints were identified:

### A. Technical Conflicts & Compatibility Risks
1. **React Version Mismatch in Monorepo (Expo SDK 57 vs. Web):**
   - **Expo SDK 57** runs on **React Native 0.86** and **React 19.2**. If the React + Vite web app uses React 18 or a different React 19 patch, monorepo workspace hoisting can cause duplicate React instances and runtime crashes.
   - **Resolution:** Use **npm/pnpm workspaces** with isolated React resolution (`nohoist` or per-app `react` versions aligned to React 19.2 where compatible, or strict workspace boundaries) and keep `packages/shared` framework-agnostic (pure JS/TS utilities, validation schemas, constants).
2. **Charting Library Divergence (`Recharts` is Web-Only):**
   - `Recharts` relies on browser DOM SVG elements and **cannot** run in React Native.
   - **Resolution:** Use `Recharts` in `apps/web` and `react-native-svg` + `victory-native` (or `react-native-gifted-charts` verified against React Native 0.86 / New Architecture) in `apps/mobile`, consuming the exact same backend analytics JSON.
3. **Expo Go vs. Native Modules (Voice/STT & Secure Store):**
   - `expo-secure-store` and `expo-speech` (TTS) work out of the box in Expo SDK 57, but native Speech-to-Text (`expo-speech-recognition`) requires a **custom Expo Development Build** (not plain Expo Go).
   - **Resolution:** Plan an **EAS Development Build** for Android testing early, and provide a fallback audio-upload/manual-input path if testing in Expo Go.
4. **Secure Coding Challenge Execution (Module 10):**
   - Executing student-submitted code via Node.js `eval()`, `vm`, or `child_process` on the API server creates a critical **Remote Code Execution (RCE)** vulnerability.
   - **Resolution:** Never execute untrusted code on the Express server. Integrate **Judge0 CE** or **Piston** (either self-hosted via Docker with `--network=none` and memory/CPU caps, or via their hosted API).

### B. External / Paid Services vs. Zero-Cost Implementations
| Feature | Self-Contained / Free Approach | Optional Paid / External Service |
| :--- | :--- | :--- |
| **Question DNA (Similarity)** | TF-IDF + Cosine Similarity + Jaccard/Levenshtein | OpenAI/Gemini Embeddings API |
| **Adaptive Difficulty** | Rule-based Elo / IRT-inspired tiered engine | ML model (overkill for cold-start academic data) |
| **Explain Your Answer** | Keyword/Concept-rubric matching + Teacher review queue | LLM Semantic Grader (Gemini/OpenAI) |
| **Voice TTS / STT** | Web Speech API (`web`) + `expo-speech` (`mobile` TTS) | Deepgram / Whisper API (if cross-browser/offline STT needed) |
| **Multilingual Quiz** | `i18next` UI localization + multi-language question fields | Google Translate / DeepL API (auto-translation) |
| **Code Execution** | Self-hosted Judge0/Piston Docker container | RapidAPI Judge0 (freemium quota) |
| **File Uploads & Email** | Local disk (dev) + Nodemailer SMTP | Cloudinary (free tier) + Resend/Brevo (free tier) |

### C. Missing Requirements Addressed in This Plan
1. **Password Reset & Account Recovery:** Added OTP/token email reset flow with hashed tokens and expiry.
2. **Live Battle Reconnection:** Added Socket.IO room-state synchronization if a mobile/web client briefly drops connection.
3. **Subjective Grading Queue:** Added a teacher evaluation queue for *Explain Your Answer* and *Reverse Quiz* submissions.
4. **Academic Integrity:** Added tab-switch/app-background event logging alongside *Anti-Guessing Intelligence*.
5. **Bulk Question Import:** Added CSV/JSON question import for teachers to populate banks quickly.

---

## 1. Complete System Architecture

### High-Level Architecture Diagram

```text
+-----------------------------------+       +-----------------------------------+
|          WEB APPLICATION          |       |        MOBILE APPLICATION         |
|   React.js + Vite + Tailwind CSS  |       |  React Native + Expo SDK 57 (TS)  |
|  React Router | Axios | Recharts  |       | Expo Router | SecureStore | SVG   |
+-----------------+-----------------+       +-----------------+-----------------+
                  |                                           |
                  |   HTTPS REST (JSON) + WSS (Socket.IO)     |
                  +---------------------+---------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
|                           UNIFIED BACKEND (Node.js + Express)                 |
|                                                                               |
|  +-----------------------+  +----------------------+  +--------------------+  |
|  |  REST API Layer       |  |  Socket.IO Server    |  |  Background Jobs   |  |
|  |  - Auth & RBAC        |  |  - Live Quiz Rooms   |  |  - Retention Cron  |  |
|  |  - Quiz/Question CRUD |  |  - Real-Time Sync    |  |  - Quality Metrics |  |
|  |  - Analytics & Export |  |  - Live Leaderboard  |  |  - Email Alerts    |  |
|  +-----------+-----------+  +----------+-----------+  +---------+----------+  |
|              |                         |                        |             |
|  +-----------v-------------------------v------------------------v----------+  |
|  |                    Intelligence & Service Layer                         |  |
|  |  Adaptive Engine | Question DNA | Gap Detector | Anti-Guessing | SM-2   |  |
|  +------------------------------------+------------------------------------+  |
+---------------------------------------+---------------------------------------+
                                        |
           +----------------------------+----------------------------+
           |                            |                            |
           v                            v                            v
+---------------------+   +---------------------------+   +---------------------+
|   MongoDB Atlas     |   | Code Sandbox (Judge0 /    |   | External Services   |
|  (Single Shared DB) |   | Piston Docker Container)  |   | Cloudinary | SMTP   |
+---------------------+   +---------------------------+   +---------------------+
```

### Communication & Integration Flows
1. **Web & Mobile Integration:** Both frontends consume the exact same `/api/v1/*` REST endpoints and Socket.IO namespaces. Shared validation rules, role constants, and scoring constants live in `packages/shared`.
2. **Authentication Flow:**
   - Login returns a short-lived **Access JWT** (`15m`) and a long-lived **Refresh Token** (`7d`, stored hashed in MongoDB).
   - **Web:** Access token in memory/state + Refresh token in `HttpOnly`, `Secure`, `SameSite=Strict` cookie (or encrypted storage if cross-origin constraints require).
   - **Mobile:** Access & Refresh tokens stored in `expo-secure-store` (Android Keystore-backed). Axios interceptors automatically refresh expired access tokens.
3. **Real-Time Communication (Socket.IO):**
   - Authenticated via JWT in `socket.handshake.auth.token`.
   - Manages Live Quiz Battle rooms (`live:join`, `live:start`, `live:question`, `live:answer`, `live:leaderboard`, `live:ended`).
4. **Database Communication:** Mongoose ODM with connection pooling, schema validation, and compound indexes on a single MongoDB Atlas cluster.

---

## 2. Project Folder Structure (Monorepo)

```text
quizmaster-intelligence/
├── package.json                      # Workspace root (scripts, shared lint/format)
├── .gitignore
├── docker-compose.yml                # Optional local MongoDB + Judge0/Piston sandbox
│
├── packages/
│   └── shared/                       # Framework-agnostic shared constants & helpers
│       ├── package.json
│       ├── constants/
│       │   ├── roles.js              # ADMIN, TEACHER, STUDENT
│       │   ├── difficulty.js         # EASY, MEDIUM, HARD, ADAPTIVE_THRESHOLDS
│       │   └── badges.js             # Achievement definitions
│       └── utils/
│           ├── validators.js         # Email, password, quiz payload rules
│           └── scoring.js            # Confidence matrix & retention interval constants
│
├── apps/
│   ├── api/                          # Node.js + Express + Socket.IO Backend
│   │   ├── package.json
│   │   ├── .env.example
│   │   ├── src/
│   │   │   ├── server.js             # HTTP + Socket.IO bootstrap
│   │   │   ├── app.js                # Express app, middleware, route mounting
│   │   │   ├── config/
│   │   │   │   ├── db.js             # MongoDB connection
│   │   │   │   ├── env.js            # Validated env variables
│   │   │   │   └── cloudinary.js     # Media upload config
│   │   │   ├── models/               # Mongoose schemas (12 collections)
│   │   │   ├── routes/               # Express route definitions (/api/v1/*)
│   │   │   ├── controllers/          # Request/response handlers
│   │   │   ├── services/             # Business & Intelligence logic
│   │   │   │   ├── adaptive.service.js
│   │   │   │   ├── questionDna.service.js
│   │   │   │   ├── knowledgeGap.service.js
│   │   │   │   ├── retention.service.js
│   │   │   │   ├── antiGuessing.service.js
│   │   │   │   ├── quality.service.js
│   │   │   │   ├── codeRunner.service.js
│   │   │   │   └── email.service.js
│   │   │   ├── middleware/
│   │   │   │   ├── auth.middleware.js
│   │   │   │   ├── role.middleware.js
│   │   │   │   ├── validate.middleware.js
│   │   │   │   ├── rateLimit.middleware.js
│   │   │   │   └── error.middleware.js
│   │   │   ├── sockets/
│   │   │   │   ├── index.js
│   │   │   │   └── liveQuiz.handler.js
│   │   │   ├── jobs/
│   │   │   │   └── retentionScheduler.js
│   │   │   └── utils/
│   │   │       ├── jwt.js
│   │   │       ├── tfidf.js
│   │   │       └── logger.js
│   │   └── tests/
│   │       ├── unit/
│   │       ├── integration/
│   │       └── security/
│   │
│   ├── web/                          # React.js + Vite + Tailwind CSS (JavaScript)
│   │   ├── package.json
│   │   ├── vite.config.js
│   │   ├── tailwind.config.js
│   │   ├── index.html
│   │   └── src/
│   │       ├── main.jsx
│   │       ├── App.jsx
│   │       ├── api/                  # Axios instance & endpoint modules
│   │       ├── context/              # AuthContext, ThemeContext, SocketContext
│   │       ├── hooks/                # useAuth, useSocket, useSpeech, useResponsive
│   │       ├── components/
│   │       │   ├── common/           # Navbar, Sidebar, DataTable, Modal, Charts
│   │       │   ├── quiz/             # QuestionCard, ConfidenceSlider, CodeEditor
│   │       │   ├── analytics/        # KnowledgeGraph, WhatIfSimulator, GapChart
│   │       │   └── passport/         # BadgeGrid, DigitalPassportCard
│   │       ├── pages/
│   │       │   ├── auth/             # Login, Register, ForgotPassword
│   │       │   ├── admin/            # UserMgmt, SystemStats, QualityAudit
│   │       │   ├── teacher/          # QuizBuilder, QuestionBank, GradingQueue, LiveHost
│   │       │   └── student/          # Dashboard, TakeQuiz, LiveBattle, Retention, Passport
│   │       ├── i18n/                 # en.json, hi.json, es.json, etc.
│   │       └── tests/
│   │
│   └── mobile/                       # React Native + Expo SDK 57 + Expo Router (TypeScript)
│       ├── package.json
│       ├── app.json
│       ├── tsconfig.json
│       ├── metro.config.js           # Monorepo Metro resolver config
│       ├── app/                      # Expo Router file-based navigation
│       │   ├── _layout.tsx
│       │   ├── (auth)/               # login.tsx, register.tsx, forgot-password.tsx
│       │   ├── (tabs)/               # index.tsx (Dashboard), quizzes.tsx, analytics.tsx, passport.tsx
│       │   ├── quiz/[id].tsx         # Adaptive/Standard Quiz Player
│       │   ├── live/[code].tsx       # Live Quiz Battle screen
│       │   ├── coding/[id].tsx       # Mobile Coding Challenge view
│       │   └── reverse-quiz/         # Student question creation screen
│       ├── src/
│       │   ├── api/                  # Axios + SecureStore token interceptor
│       │   ├── context/              # AuthContext, SocketContext
│       │   ├── components/           # Native UI cards, ConfidencePicker, NativeCharts
│       │   ├── hooks/                # useVoiceQuiz, useSocket
│       │   └── types/                # TypeScript interfaces
│       └── __tests__/
```

---

## 3. Database Schema Design (MongoDB + Mongoose)

All 12 collections reside in one shared MongoDB database:

| # | Collection | Purpose | Important Fields | Relationships | Validation & Indexes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `users` | Accounts & roles | `name`, `email`, `passwordHash`, `role` (`admin\|teacher\|student`), `preferredLang`, `avatarUrl`, `isActive`, `xp`, `streakDays` | Referenced by quizzes, attempts, passports | Unique index on `email`; `role` enum; bcrypt hash required |
| 2 | `refresh_tokens` | Session & token rotation | `userId`, `tokenHash`, `deviceInfo`, `expiresAt`, `revokedAt` | `userId -> users._id` | TTL index on `expiresAt`; index on `tokenHash` |
| 3 | `knowledge_concepts` | Topic graph & prerequisites | `name`, `subject`, `description`, `parentConceptId`, `prerequisites[]`, `difficultyWeight` | Self-referencing `parentConceptId` & `prerequisites` | Unique compound index `(subject, name)` |
| 4 | `questions` | Master Question Bank | `authorId`, `type` (`mcq\|true_false\|short_text\|coding\|scenario`), `prompt`, `translations` (Map), `options[]`, `correctAnswer`, `explanation`, `difficulty` (`1-5`), `conceptId`, `tags[]`, `dnaVector` (TF-IDF tokens/weights), `qualityStats` (`attempts`, `correctRate`, `discriminationIndex`, `flagged`), `codeTemplate`, `testCases[]` | `authorId -> users._id`, `conceptId -> knowledge_concepts._id` | Text index on `prompt`, `tags`; index on `(conceptId, difficulty)` |
| 5 | `quizzes` | Quiz definitions & modes | `title`, `description`, `creatorId`, `mode` (`standard\|adaptive\|blind\|live_battle\|scenario\|reverse`), `questionIds[]`, `conceptIds[]`, `durationMinutes`, `isPublished`, `allowConfidence`, `allowExplainAnswer`, `voiceEnabled`, `settings` | `creatorId -> users._id`, `questionIds -> questions._id` | Index on `(creatorId, isPublished)`; `durationMinutes >= 1` |
| 6 | `quiz_attempts` | Student submissions & telemetry | `quizId`, `studentId`, `anonymousAlias` (for Blind Mode), `status` (`in_progress\|submitted\|graded`), `answers[]` (`questionId`, `selectedAnswer`, `explanationText`, `confidenceLevel` `1-5`, `timeSpentMs`, `difficultyAtTime`, `isCorrect`, `teacherFeedback`), `score`, `maxScore`, `antiGuessingFlags[]`, `tabSwitchCount`, `startedAt`, `submittedAt` | `quizId -> quizzes._id`, `studentId -> users._id` | Compound index `(studentId, quizId, createdAt)`; `confidenceLevel` 1–5 |
| 7 | `live_sessions` | Real-time Quiz Battle rooms | `quizId`, `hostId`, `joinCode` (6-char), `status` (`waiting\|active\|completed`), `currentQuestionIndex`, `participants[]` (`userId`, `name`, `score`, `streak`, `connected`) | `quizId -> quizzes._id`, `hostId -> users._id` | Unique index on `joinCode`; status index |
| 8 | `retention_schedules` | 1, 3, 7, 30-day revision | `studentId`, `questionId`, `conceptId`, `intervalDay` (`1\|3\|7\|30`), `nextReviewAt`, `lastReviewedAt`, `status` (`pending\|completed\|overdue`), `history[]` | `studentId -> users._id`, `questionId -> questions._id` | Compound index `(studentId, status, nextReviewAt)` |
| 9 | `mistake_logs` | Mistake-to-Mastery tracker | `studentId`, `conceptId`, `questionId`, `attemptId`, `mistakeCount`, `mastered`, `recommendedQuizId` | `studentId -> users._id`, `conceptId -> knowledge_concepts._id` | Compound index `(studentId, mastered, conceptId)` |
| 10 | `reverse_questions` | Student-created questions | `studentId`, `givenAnswer`, `conceptId`, `createdPrompt`, `options[]`, `status` (`pending_review\|approved\|rejected`), `reviewerId`, `qualityScore` | `studentId -> users._id`, `conceptId -> knowledge_concepts._id` | Index on `(status, conceptId)` |
| 11 | `coding_submissions` | Coding challenge runs | `studentId`, `questionId`, `attemptId`, `language`, `sourceCode`, `passedTests`, `totalTests`, `executionTimeMs`, `memoryKb`, `stdout`, `stderr` | `studentId -> users._id`, `questionId -> questions._id` | Index on `(studentId, questionId)` |
| 12 | `user_passports` | Digital Learning Passport | `studentId`, `credentialHash` (SHA-256), `badges[]` (`badgeId`, `title`, `earnedAt`, `criteria`), `masteredConcepts[]`, `totalQuizzes`, `avgAccuracy` | Unique `studentId -> users._id` | Unique index on `studentId` and `credentialHash` |

---

## 4. API Endpoint Documentation (`/api/v1`)

### A. Authentication & User Management
| Method | Endpoint | Purpose | Role | Request | Expected Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Register user | Public | `{name, email, password, role}` | `201` `{user, accessToken}` + Refresh token |
| `POST` | `/auth/login` | Login user | Public | `{email, password}` | `200` `{user, accessToken, refreshToken}` |
| `POST` | `/auth/refresh` | Rotate access token | Public | `{refreshToken}` (or Cookie) | `200` `{accessToken, refreshToken}` |
| `POST` | `/auth/logout` | Revoke refresh token | Auth | `{refreshToken}` | `200` `{message}` |
| `POST` | `/auth/forgot-password` | Send reset OTP | Public | `{email}` | `200` `{message}` |
| `POST` | `/auth/reset-password` | Reset password via OTP | Public | `{email, otp, newPassword}` | `200` `{message}` |
| `GET` | `/users/me` | Get own profile | Auth | — | `200` `{user}` |
| `GET` | `/admin/users` | List/filter users | Admin | `?role=&page=&search=` | `200` `{users[], pagination}` |
| `PATCH` | `/admin/users/:id/status` | Activate/deactivate user | Admin | `{isActive}` | `200` `{user}` |

### B. Question Bank, Question DNA & Concept Graph
| Method | Endpoint | Purpose | Role | Request | Expected Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/questions/check-dna` | Check duplicate/similar questions | Teacher, Admin | `{prompt, conceptId}` | `200` `{matches: [{questionId, prompt, similarity}]}` |
| `POST` | `/questions` | Create question | Teacher, Admin | Question payload | `201` `{question}` |
| `POST` | `/questions/bulk` | Bulk CSV/JSON import | Teacher, Admin | `{questions[]}` | `201` `{insertedCount, duplicatesSkipped}` |
| `GET` | `/questions` | Search/filter questions | Teacher, Admin | `?conceptId=&difficulty=&flagged=` | `200` `{questions[], pagination}` |
| `PUT` | `/questions/:id` | Update question | Teacher, Admin | Question fields | `200` `{question}` |
| `DELETE` | `/questions/:id` | Delete question | Teacher, Admin | — | `200` `{message}` |
| `GET` | `/concepts` | Get concept knowledge map | Auth | `?subject=` | `200` `{nodes[], edges[]}` |
| `POST` | `/concepts` | Create concept & prerequisites | Teacher, Admin | `{name, subject, prerequisites[]}` | `201` `{concept}` |

### C. Quizzes, Participation, Evaluation & Blind Mode
| Method | Endpoint | Purpose | Role | Request | Expected Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/quizzes` | Create quiz | Teacher, Admin | Quiz config + `questionIds[]` | `201` `{quiz}` |
| `GET` | `/quizzes` | List available quizzes | Auth | `?mode=&conceptId=` | `200` `{quizzes[]}` |
| `GET` | `/quizzes/:id/start` | Start quiz attempt (strips answers!) | Student | — | `200` `{attemptId, quiz, firstQuestion(s)}` |
| `POST` | `/attempts/:id/answer` | Submit answer + confidence + explanation; returns next adaptive question if adaptive | Student | `{questionId, answer, confidence, explanation, timeSpentMs}` | `200` `{saved, nextQuestion?}` |
| `POST` | `/attempts/:id/submit` | Finalize quiz & trigger evaluation | Student | `{tabSwitchCount}` | `200` `{result, antiGuessingFlags, badgesEarned}` |
| `GET` | `/attempts/:id/result` | View detailed result | Student, Teacher | — | `200` `{attempt, breakdown, gaps}` |
| `GET` | `/teacher/grading-queue` | List attempts needing manual/blind review | Teacher | `?blindOnly=true` | `200` `{submissions[]}` (student identity masked if Blind Mode) |
| `PATCH` | `/teacher/attempts/:id/grade` | Grade explanation/subjective answer | Teacher | `{questionId, score, feedback}` | `200` `{updatedAttempt}` |

### D. Live Battle, Coding, Reverse Quiz, Retention, Analytics & Passport
| Method | Endpoint | Purpose | Role | Request | Expected Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/live/sessions` | Host a live quiz battle | Teacher | `{quizId}` | `201` `{sessionId, joinCode}` |
| `GET` | `/live/sessions/:code` | Validate join code | Student | — | `200` `{sessionInfo}` |
| `POST` | `/coding/execute` | Run code against test cases | Student | `{questionId, language, sourceCode}` | `200` `{passedTests, totalTests, results[]}` |
| `POST` | `/reverse-quiz` | Submit student-created question | Student | `{givenAnswer, conceptId, createdPrompt, options}` | `201` `{reverseQuestion}` |
| `PATCH` | `/reverse-quiz/:id/review` | Approve/reject reverse question | Teacher | `{status, qualityScore}` | `200` `{reverseQuestion}` |
| `GET` | `/retention/due` | Get due 1/3/7/30-day revision items | Student | — | `200` `{dueItems[]}` |
| `POST` | `/retention/:id/complete` | Complete revision & schedule next interval | Student | `{isCorrect}` | `200` `{nextReviewAt, intervalDay}` |
| `GET` | `/mistakes/practice` | Get Mistake-to-Mastery practice set | Student | — | `200` `{weakConcepts[], practiceQuestions[]}` |
| `GET` | `/analytics/student/me` | Student performance & gap analytics | Student | — | `200` `{accuracyTrend, gaps, confidenceMatrix}` |
| `POST` | `/analytics/what-if` | Run What-If score/mastery simulation | Student | `{targetConceptIds[], simulatedAccuracy}` | `200` `{projectedScore, projectedMastery}` |
| `GET` | `/analytics/teacher/quiz/:id` | Question quality & class metrics | Teacher | — | `200` `{questionQuality[], antiGuessingAlerts[]}` |
| `GET` | `/analytics/admin/overview` | System-wide real DB metrics | Admin | — | `200` `{usersCount, quizzesCount, avgAccuracy}` |
| `GET` | `/passport/me` | Get Digital Learning Passport | Student | — | `200` `{passport, badges, credentialHash}` |
| `GET` | `/passport/verify/:hash` | Public verification of passport | Public | — | `200` `{valid, studentName, badges, issuedAt}` |

### E. Real-Time Socket.IO Events (`/live`)
- **Client -> Server:** `live:join` (`{joinCode}`), `live:start` (`{joinCode}`), `live:answer` (`{joinCode, questionId, answer, timeSpentMs}`), `live:next` (`{joinCode}`)
- **Server -> Client:** `live:lobby_update` (`{participants}`), `live:question` (`{question, index, timeLimit}`), `live:leaderboard` (`{topParticipants}`), `live:ended` (`{finalStandings}`)

---

## 5. Module-Wise Implementation Strategy (All 12 Modules)

1. **User Authentication & Role Management:**
   - *Web/Mobile:* Login, Register, Forgot Password, Role-guarded routes (`Admin`, `Teacher`, `Student`).
   - *Backend/DB:* `users`, `refresh_tokens`, bcrypt (cost 12), JWT + RBAC middleware.
   - *Dependencies:* None (Foundation). *Testing:* Auth unit tests, RBAC 401/403 endpoint tests.
2. **Smart Dashboard Management:**
   - *Web/Mobile:* Role-specific dashboards fetching live MongoDB aggregations (no hardcoded stats): Student (due revisions, weak topics, recent scores), Teacher (pending grading, quiz stats), Admin (user/system health).
   - *Dependencies:* Modules 1, 3, 6, 11.
3. **Quiz Creation & Management:**
   - *Web/Mobile:* Teacher multi-step quiz builder (mode selection, timer, blind/confidence/explain toggles); Mobile allows quick publish/toggle & viewing.
   - *Dependencies:* Modules 1, 4.
4. **Advanced Question Bank Management:**
   - *Web/Mobile:* CRUD for MCQ, True/False, Short Text, Scenario, Coding; tag/concept filtering; bulk CSV/JSON import; real-time *Question DNA* duplicate warning.
   - *Dependencies:* Modules 1, 8.
5. **Real-Time Quiz Participation:**
   - *Web/Mobile:* Standard & Live Battle modes via Socket.IO; countdown timer, auto-submit on timeout, reconnect state recovery.
   - *Dependencies:* Modules 1, 3, 4.
6. **Automated Evaluation & Result Management:**
   - *Web/Mobile:* Instant grading for objective questions, rubric/teacher queue for subjective/Blind Mode, detailed result breakdown.
   - *Dependencies:* Modules 3, 5.
7. **Adaptive Learning & Difficulty Management:**
   - *Backend:* Stateful per-attempt difficulty pointer (`1–5`). Correct + fast + high-confidence steps up difficulty; incorrect steps down.
   - *Dependencies:* Modules 4, 5, 6.
8. **Concept Connection & Knowledge Mapping:**
   - *Web/Mobile:* Interactive prerequisite concept graph (SVG/Canvas on Web, list/tree view on Mobile) showing mastered vs. weak concepts.
   - *Dependencies:* Modules 4, 6.
9. **Voice-Based & Multilingual Quiz:**
   - *Web/Mobile:* `i18next` UI switching + question `translations` map; TTS (`speechSynthesis` on Web, `expo-speech` on Android) to read questions aloud; STT voice answer input on supported browsers/dev-build Android.
   - *Dependencies:* Modules 4, 5.
10. **Real-World Scenario & Coding Challenge:**
    - *Web/Mobile:* Multi-step scenario prompts + code editor (`Monaco`/`CodeMirror` on Web; syntax-friendly monospace editor on Mobile) executing via sandboxed Judge0/Piston API against hidden test cases.
    - *Dependencies:* Modules 4, 6.
11. **Performance Analytics & What-If Simulator:**
    - *Web/Mobile:* Recharts (Web) & Native SVG charts (Mobile) for accuracy trends, confidence-accuracy matrix, and interactive *What-If* sliders recalculating projected mastery from real attempt history.
    - *Dependencies:* Modules 6, 8.
12. **Digital Learning Passport & Achievement Management:**
    - *Web/Mobile:* Earned badges, mastered concept seals, SHA-256 verifiable credential hash, QR code/link for public verification, and printable/exportable summary.
    - *Dependencies:* Modules 6, 8, 11.

---

## 6. Unique Features & AI/Intelligence Strategy (All 12 Innovations)

All intelligence features are designed to produce **real, deterministic, non-fake results** without unnecessary paid AI dependencies:

| # | Unique Feature | Implementation Method | Algorithm / Logic |
| :--- | :--- | :--- | :--- |
| 1 | **Question DNA** | Deterministic NLP (Algorithmic) | Normalize text (lowercase, stopword removal, stemming) -> compute **TF-IDF vector** stored on `questions.dnaVector` -> compare new question against same-concept questions using **Cosine Similarity** (flag if >= 0.75). |
| 2 | **Confidence-Based Assessment** | Rule-Based Analytics | Students rate confidence (`1–5`) per question. Mapped into 4 quadrants: *Mastered* (High Conf + Correct), *Lucky Guess* (Low Conf + Correct), *Misconception* (High Conf + Wrong — highest priority for review), *Knowledge Gap* (Low Conf + Wrong). |
| 3 | **Knowledge Gap Detector** | Statistical Aggregation | Aggregates accuracy, confidence, and prerequisite dependencies per `conceptId`. Concepts with weighted mastery < 60% or high *Misconception* rate are flagged as gaps, prioritizing root prerequisite concepts first. |
| 4 | **Explain Your Answer Mode** | Hybrid (Keyword Rubric + Teacher Review) | Auto-scores student explanation against teacher-defined key concepts/rubric tokens (Jaccard/keyword overlap) and places it in the Teacher Grading Queue for final override. *(Optional LLM adapter can be plugged in).* |
| 5 | **Blind Quiz Mode** | Access-Control Projection | When `quiz.mode === 'blind'`, teacher grading endpoints project `anonymousAlias` (e.g., `"Candidate-482"`) and omit `studentId` name/email until grading is finalized. |
| 6 | **Reverse Quiz Challenge** | Workflow + Rubric | System provides an answer + concept; student authors a valid question + distractors -> stored in `reverse_questions` -> Teacher approves/scores -> approved questions can be promoted to Question Bank. |
| 7 | **Memory Retention Tracker** | Spaced Repetition Scheduler | Incorrect or weak-confidence items generate a `retention_schedules` record at **Day 1**. Completing a review advances `intervalDay` through `1 -> 3 -> 7 -> 30` days (resets to `1` on failure). Daily cron marks overdue items. |
| 8 | **Mistake-to-Mastery** | Rule-Based Recommendation | Wrong answers log into `mistake_logs`. Endpoint queries unmastered concepts and serves targeted lower/same-difficulty practice questions until 3 consecutive correct answers mark the concept `mastered`. |
| 9 | **Adaptive Difficulty Engine** | Rule-Based Elo/Tiered Engine | Starts at difficulty `3`. Updates running ability `theta`: Correct answer increases `theta` (+0.5, +0.75 if high confidence & fast); Wrong decreases `theta` (-0.5, -0.75 if high confidence). Next question selects closest unused difficulty `1–5`. |
| 10 | **Live Quiz Battle** | Real-Time WebSockets | Socket.IO room with 6-char join code; server-authoritative timer; speed-weighted scoring + streak multiplier; live leaderboard broadcast after each question. |
| 11 | **Anti-Guessing Intelligence** | Statistical Anomaly Detection | Flags attempts when: (a) response time < 2.5s on long prompts (>150 chars), (b) uniform option-position bias (e.g., >80% Option A), (c) high tab-switch count, or (d) rapid consecutive wrong guesses. Surfaced to teachers for review. |
| 12 | **Question Quality Intelligence** | Psychometric Metrics (CTT) | Computed from real `quiz_attempts`: **Facility Index** (`p = correct / total`; flags too easy > 0.9 or too hard < 0.15) and **Discrimination Index** (`D = p_top27% - p_bottom27%`; flags negative/low `D < 0.15` for teacher revision). |

---

## 7. Technology & Dependency List

- **Backend (`apps/api`):** `express`, `mongoose`, `socket.io`, `jsonwebtoken`, `bcryptjs`, `zod`, `helmet`, `cors`, `express-rate-limit`, `multer`, `cloudinary`, `nodemailer`, `node-cron`, `natural` (for TF-IDF/stemming), `dotenv`, `winston`. *Dev:* `jest`, `supertest`, `mongodb-memory-server`.
- **Web (`apps/web`):** `react` (19.x), `react-dom`, `vite`, `tailwindcss`, `react-router-dom`, `axios`, `recharts`, `socket.io-client`, `lucide-react`, `i18next`, `react-i18next`, `@monaco-editor/react` (or `@uiw/react-codemirror`).
- **Mobile (`apps/mobile`):** `expo` (~57.0.0), `react-native` (0.86.x), `expo-router`, `typescript`, `expo-secure-store`, `expo-speech`, `axios`, `socket.io-client`, `react-native-svg`, `victory-native` (or `react-native-gifted-charts`), `lucide-react-native`, `i18next`, `react-i18next`.
- **External Services:** MongoDB Atlas (Free M0), Cloudinary (Free tier), SMTP/Brevo (Free tier), Judge0 CE / Piston Docker (Self-hosted free).

---

## 8. UI/UX & Responsive Design Strategy

- **Unified Branding:** Consistent color palette (Deep Indigo primary `#4F46E5`, Emerald `#10B981` for mastery, Amber `#F59E0B` for caution/gaps, Rose `#EF4444` for alerts), typography, and icon language (`Lucide`) across Web and Android.
- **Web Responsive Breakpoints (Tailwind CSS):**
  - **320px & 375px (Mobile Browser):** Single-column stacked cards, collapsible bottom/drawer navigation, touch-friendly >= 44px tap targets, horizontally scrollable data tables.
  - **768px (Tablet):** 2-column dashboard grids, collapsible sidebar.
  - **1024px & 1366px (Laptop):** Persistent left sidebar, 2–3 column analytics grid, split-pane coding/scenario view.
  - **1920px (Desktop):** Max-width container (`max-w-7xl` / `1440px`) centered with generous whitespace so charts and quiz cards never stretch awkwardly.
- **Android Mobile UI (`Expo Router`):**
  - Native bottom tab bar (`Dashboard`, `Quizzes`, `Analytics`, `Passport`) + stack screens for active quiz/live battle.
  - Edge-to-edge safe area handling (`react-native-safe-area-context`) for Android SDK 57.

---

## 9. Security Strategy

1. **Authentication & Storage:** `bcrypt` (12 rounds), short-lived JWT (`15m`) + rotating Refresh Tokens (`7d`), `expo-secure-store` on Android, `HttpOnly` cookies on Web.
2. **Authorization:** Strict RBAC middleware (`authorize('admin', 'teacher')`) + resource-ownership checks (e.g., a student cannot fetch another student's attempt).
3. **Anti-Answer-Leakage:** `GET /quizzes/:id/start` and adaptive question responses **explicitly strip** `correctAnswer`, `explanation`, and hidden `testCases` at the Mongoose/DTO projection layer.
4. **Input Validation & API Protection:** `zod` schema validation on every body/query/param; `helmet` security headers; strict `cors` allowlist; `express-rate-limit` (stricter limits on `/auth/*` and `/coding/execute`).
5. **Password Reset Security:** 6-digit OTP stored as SHA-256 hash with 10-minute expiry and max 5 attempts.
6. **Secure File Uploads:** Validate MIME type + magic bytes, max file size (e.g., 2MB), upload to Cloudinary rather than executing/serving raw files from API server.
7. **Sandboxed Code Execution:** Run untrusted code only inside isolated Judge0/Piston containers with network disabled, 128MB RAM cap, and 3s CPU timeout.
8. **Secrets Management:** `.env` excluded via `.gitignore`; startup validation in `config/env.js` fails fast if `JWT_SECRET` or `MONGO_URI` is missing.

---

## 10. Testing Strategy

1. **Unit Testing (`Jest`):** Test Adaptive Engine, Question DNA TF-IDF similarity, Confidence Matrix, SM-2 Retention intervals, Anti-Guessing rules, and CTT Quality formulas.
2. **API & Integration Testing (`Supertest` + `mongodb-memory-server`):** Test all endpoints, validation errors (400), auth failures (401), RBAC denials (403), and full quiz lifecycle.
3. **Responsive Web UI Testing:** Browser DevTools viewport verification at **320px, 375px, 768px, 1024px, 1366px, and 1920px** for zero horizontal overflow and readable charts.
4. **Android Mobile Testing:** Test on Android Emulator + physical Android device via EAS Development Build / APK, verifying `SecureStore`, `expo-speech`, Socket.IO reconnection, and keyboard avoidance.
5. **Cross-Platform Synchronization Testing:** Create a quiz on Web (Teacher) -> take it on Android (Student) -> host Live Battle on Web and join from Android + Web simultaneously -> verify identical analytics on both.
6. **Security Testing:** Verify `correctAnswer` is absent from network payloads during active quizzes, test rate limiting on login, and test NoSQL injection payloads (`$ne`, `$gt`) against Zod sanitization.

---

## 11. Deployment Strategy

1. **Database:** MongoDB Atlas (M0/M2 cluster) with IP allowlist/VPC peering and automated backups.
2. **Backend:** Deploy `apps/api` to **Render**, **Railway**, or a **VPS** (must support persistent WebSockets for Socket.IO). Configure production `.env` variables.
3. **Web Frontend:** Deploy `apps/web` (`npm run build`) to **Vercel** or **Netlify** with `VITE_API_URL` and `VITE_SOCKET_URL` pointing to the HTTPS backend.
4. **Mobile Application (Android):** Build Android `.apk` (for academic demo/direct install) and `.aab` (Play Store format) using **EAS Build** (`eas build -p android --profile preview`), configured with production `EXPO_PUBLIC_API_URL`.

---

## 12. Development Phases (Dependency-Ordered)

### Phase 1: Foundation, Monorepo & Core Authentication
- **Objective:** Set up monorepo, shared DB connection, auth, RBAC, and base shells for Web & Mobile.
- **Complexity:** Medium
- **Features:** Monorepo workspaces, MongoDB connection, Register/Login/Refresh/Logout, Password Reset OTP, RBAC middleware, Web & Mobile auth screens.
- **Files/Folders:** Root `package.json`, `packages/shared/*`, `apps/api/src/{config,models/User.js,models/RefreshToken.js,middleware,routes/auth.routes.js,controllers/auth.controller.js}`, `apps/web/src/{api,context,pages/auth}`, `apps/mobile/app/(auth)`.
- **Backend Tasks:** Express + Mongoose setup, JWT + Refresh rotation, bcrypt, Zod validation, SMTP OTP service.
- **Web Tasks:** Vite + Tailwind setup, Axios interceptors, AuthContext, Login/Register/Reset pages.
- **Mobile Tasks:** Expo SDK 57 + Expo Router setup, Metro monorepo config, `expo-secure-store` token storage, Auth screens.
- **DB Tasks:** `users` and `refresh_tokens` schemas + indexes.
- **Testing:** Jest/Supertest auth & RBAC tests; verify Web & Android login against same DB.
- **Expected Output:** Users can register/login on both Web and Android with role-based redirects.
- **Dependencies:** None.
- **Completion Criteria:** 100% auth/RBAC tests pass; token refresh works on both clients.

### Phase 2: Concept Graph, Question Bank & Question DNA
- **Objective:** Build the knowledge concept hierarchy and master question bank with duplicate detection.
- **Complexity:** Medium
- **Features:** Concept CRUD & prerequisite graph, Question CRUD (MCQ, T/F, Short Text, Scenario), Bulk import, Question DNA similarity check.
- **Files/Folders:** `models/{KnowledgeConcept,Question}.js`, `services/questionDna.service.js`, `utils/tfidf.js`, `pages/teacher/QuestionBank.jsx`, `components/analytics/KnowledgeGraph.jsx`.
- **Backend Tasks:** TF-IDF vectorizer + cosine similarity endpoint (`/questions/check-dna`), bulk CSV/JSON parser.
- **Web Tasks:** Question Bank table, Question Editor modal with live DNA warning, Concept Graph viewer.
- **Mobile Tasks:** Read-only Question/Concept browser for Teachers & Concept Mastery view for Students.
- **DB Tasks:** `knowledge_concepts` and `questions` schemas + text/compound indexes.
- **Testing:** Unit test TF-IDF similarity accuracy; test bulk import validation.
- **Expected Output:** Teachers can manage concepts and questions with real-time duplicate alerts.
- **Dependencies:** Phase 1.
- **Completion Criteria:** Duplicate questions (>= 0.75 similarity) are flagged before saving.

### Phase 3: Quiz Management, Participation & Automated Evaluation
- **Objective:** Enable end-to-end quiz creation, standard participation, confidence capture, and grading.
- **Complexity:** High
- **Features:** Quiz Builder, Standard Quiz Player, Confidence-Based Assessment, Explain Your Answer, Blind Quiz Mode, Automated Evaluation & Teacher Grading Queue.
- **Files/Folders:** `models/{Quiz,QuizAttempt}.js`, `controllers/{quiz,attempt}.controller.js`, `pages/teacher/{QuizBuilder,GradingQueue}.jsx`, `pages/student/TakeQuiz.jsx`, `mobile/app/quiz/[id].tsx`.
- **Backend Tasks:** Answer-stripping DTOs, objective auto-grader, Blind Mode projection, teacher manual grading API.
- **Web Tasks:** Multi-step Quiz Builder, responsive Quiz Player with confidence slider & explanation box, Grading Queue.
- **Mobile Tasks:** Native Quiz Player with timer, confidence picker, and result summary.
- **DB Tasks:** `quizzes` and `quiz_attempts` schemas + indexes.
- **Testing:** Security test ensuring answers are never leaked in `/start`; end-to-end quiz flow on Web & Android.
- **Expected Output:** Complete quiz lifecycle working across Web and Android.
- **Dependencies:** Phase 2.
- **Completion Criteria:** Objective quizzes auto-grade; Blind Mode masks student identity during grading.

### Phase 4: Adaptive Engine, Knowledge Gaps, Retention & Mistake-to-Mastery
- **Objective:** Implement core intelligence algorithms for personalized learning.
- **Complexity:** High
- **Features:** Adaptive Difficulty Engine, Knowledge Gap Detector, Memory Retention Tracker (1/3/7/30 days), Mistake-to-Mastery, Reverse Quiz Challenge.
- **Files/Folders:** `services/{adaptive,knowledgeGap,retention}.service.js`, `models/{RetentionSchedule,MistakeLog,ReverseQuestion}.js`, `jobs/retentionScheduler.js`.
- **Backend Tasks:** Adaptive next-question selector, gap aggregation pipeline, SM-2 interval scheduler, cron job, reverse quiz endpoints.
- **Web & Mobile Tasks:** Adaptive quiz mode UI, Due Revisions tab, Mistake-to-Mastery practice flow, Reverse Quiz creation/review UI.
- **DB Tasks:** `retention_schedules`, `mistake_logs`, `reverse_questions` schemas + indexes.
- **Testing:** Unit tests for difficulty stepping, 1->3->7->30 day scheduling, and gap detection accuracy.
- **Expected Output:** Dynamic difficulty adaptation and automated revision/practice loops.
- **Dependencies:** Phase 3.
- **Completion Criteria:** Adaptive quizzes adjust difficulty per answer; retention schedules trigger accurately.

### Phase 5: Real-Time Live Quiz Battle & Voice/Multilingual Support
- **Objective:** Add Socket.IO multiplayer competitions and accessibility/multilingual features.
- **Complexity:** High
- **Features:** Live Quiz Battle (Lobby, synchronized questions, live leaderboard, reconnect recovery), Voice TTS/STT, Multilingual UI & question translations.
- **Files/Folders:** `sockets/liveQuiz.handler.js`, `models/LiveSession.js`, `web/src/i18n/*`, `mobile/app/live/[code].tsx`.
- **Backend Tasks:** Socket.IO room state manager, speed+streak scoring, JWT socket auth.
- **Web Tasks:** Live Host & Player views, `i18next` switcher, Web Speech API TTS/STT hook.
- **Mobile Tasks:** Live Battle join/play screen, `expo-speech` TTS, `i18next` integration.
- **DB Tasks:** `live_sessions` schema + unique `joinCode` index.
- **Testing:** Multi-client Socket.IO load/reconnect test (Web host + Android & Web players).
- **Expected Output:** Real-time multiplayer battles and voice-assisted multilingual quizzes.
- **Dependencies:** Phase 3.
- **Completion Criteria:** Leaderboard updates in <300ms across Web and Android clients.

### Phase 6: Coding Challenges, Analytics, What-If Simulator & Quality/Anti-Guessing
- **Objective:** Add sandboxed coding assessments, deep analytics, and integrity/quality intelligence.
- **Complexity:** High
- **Features:** Sandboxed Coding Challenges, Smart Dashboards (all 3 roles), What-If Simulator, Anti-Guessing Intelligence, Question Quality Intelligence (CTT).
- **Files/Folders:** `services/{codeRunner,antiGuessing,quality}.service.js`, `models/CodingSubmission.js`, `pages/student/Analytics.jsx`, `pages/admin/SystemStats.jsx`.
- **Backend Tasks:** Judge0/Piston integration, CTT Discrimination/Facility calculator, Anti-Guessing detector, What-If projection endpoint.
- **Web & Mobile Tasks:** Code editor + test runner UI, Recharts (Web) & Native SVG charts (Mobile), What-If interactive sliders.
- **DB Tasks:** `coding_submissions` schema + indexes.
- **Testing:** Sandbox escape/timeout tests; verify dashboard stats match real DB records.
- **Expected Output:** Secure code grading, real-time analytics, and automated quality/guessing flags.
- **Dependencies:** Phases 3 & 4.
- **Completion Criteria:** Untrusted code executes safely with timeout; all dashboards show live DB aggregations.

### Phase 7: Digital Learning Passport, Polish, E2E Testing & Deployment
- **Objective:** Complete achievement system, full cross-platform QA, and production deployment.
- **Complexity:** Medium
- **Features:** Digital Learning Passport (badges, SHA-256 hash, public verification page), responsive audit (`320px–1920px`), EAS Android build, cloud deployment.
- **Files/Folders:** `models/UserPassport.js`, `pages/student/Passport.jsx`, `mobile/app/(tabs)/passport.tsx`.
- **Backend Tasks:** Badge award engine, SHA-256 verification endpoint, production hardening.
- **Web & Mobile Tasks:** Passport UI + public verify route, full responsive & Android UI polish.
- **Testing:** Full E2E cross-platform sync test, responsive audit at all 6 widths, security audit.
- **Expected Output:** Production-ready Web app, deployed API, MongoDB Atlas, and installable Android APK.
- **Dependencies:** Phases 1–6.
- **Completion Criteria:** All 12 modules and 12 unique features verified end-to-end on Laptop & Android.

---

## 13. Potential Technical Challenges & Solutions

1. **Expo SDK 57 + Monorepo Metro Resolution:** Metro may fail to resolve packages hoisted to the root `node_modules`. *Solution:* Configure `watchFolders` and `nodeModulesPaths` in `apps/mobile/metro.config.js`.
2. **Android Localhost API Connectivity:** Android emulators/devices cannot reach `localhost:5000` on the host machine. *Solution:* Use `10.0.2.2` for Android Emulator, LAN IP for physical devices during dev, and HTTPS domain in production.
3. **Socket.IO Dropouts on Mobile Networks:** Backgrounding the Android app drops WebSockets. *Solution:* Store active quiz/live state in MongoDB (`live_sessions` / `quiz_attempts`) and emit a `live:sync_state` event on reconnect.
4. **Cold-Start Quality Metrics:** Question Quality (Discrimination Index) requires sufficient attempt data. *Solution:* Only compute and flag quality metrics once `attempts >= 10`, displaying `"Insufficient Data"` beforehand.

---

## 14. Final Implementation Checklist

- [ ] Monorepo initialized with `apps/api`, `apps/web`, `apps/mobile` (Expo SDK 57), and `packages/shared`.
- [ ] Single MongoDB database with all 12 schemas and indexes configured.
- [ ] Unified REST API + Socket.IO server with JWT, Refresh Tokens, and 3-role RBAC.
- [ ] All 12 Main Modules implemented and connected to live database records.
- [ ] All 12 Unique Features implemented with real algorithms (no fake AI or hardcoded mocks).
- [ ] Web UI verified at `320px`, `375px`, `768px`, `1024px`, `1366px`, and `1920px`.
- [ ] Android app tested on Emulator/Device with `SecureStore` and EAS Build.
- [ ] Answer-leakage prevention, rate limiting, and sandboxed code execution verified.
- [ ] Production deployment (Atlas + Backend + Web + Android APK) documented and verified.
