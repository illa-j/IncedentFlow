# IncidentFlow

IncidentFlow — вебзастосунок для моніторингу доступності HTTP-сервісів.
Користувач додає URL, worker періодично перевіряє його, після підтвердженого
падіння відкривається інцидент і надсилається сповіщення в Telegram; також є
публічні Status Pages, вхід через Telegram/Google, оплата Telegram Stars та
окрема адмін-панель.

## Подання курсу

- **Заявлений рівень:** A
- **GitHub:** <https://github.com/illa-j/IncidentFlow>
- **Публічний застосунок (Railway):** <https://frontend-production-a391d57f.up.railway.app>
- **Стек:** Next.js 16.5.1 (App Router), React 19, TypeScript strict, TanStack Query, Zustand, React Hook Form + Zod, Tailwind CSS 4; FastAPI (Python 3.14), PostgreSQL 16, Redis 7, ARQ, Telegram Bot API.

## Що вміє застосунок

- CRUD моніторів (інтервал 30 с–24 год, очікуваний статус, таймаут), автоматичні перевірки worker-ом та інциденти з таймлайном.
- Telegram: один бот, long polling, сповіщення з inline-кнопками, команди й прив'язка акаунта; також Telegram Login Widget і Google ID token.
- Публічні Status Pages `/status/[slug]` із SSR, 404 та автоматичним оновленням.
- Telegram Stars: плани Starter/Pro/Team, checkout і refund в адмінці.
- Адмін-панель: owner/admin-сесія, користувачі, платежі, аудит, read-only каталоги, діагностика.
- Свідомі межі: один регіон worker-а, без мультирегіону, спільних команд/учасників і кастомних доменів.

## Як запустити локально

Потрібні Docker Engine, Docker Compose v2 і Python 3 для генерації секретів.

```bash
git clone git@github.com:illa-j/IncidentFlow.git IncidentFlow
cd IncidentFlow
cp infra/.env.example infra/.env
cp backend/.env.example backend/.env
python3 -c "import secrets; print(secrets.token_urlsafe(64))"  # згенерувати два різні секрети
cd infra
docker compose up -d --build
```

У `backend/.env` потрібно заповнити `SECRET_KEY_ACCESS`, `SECRET_KEY_REFRESH`
(два різні секрети), `ADMIN_PASSWORD`, за потреби `BOT_TOKEN`, `BOT_USERNAME` і
`GOOGLE_CLIENT_ID`. Застосунок відкривається на `http://localhost:8081`,
адмін-панель — `/admin/login`. Міграції Alembic виконує сервіс `migrator`
(поточний head — `a6b7c8d9e0f1`). Шаблони змінних: `backend/.env.example`,
`backend/.env.production.example`, `backend/.env.railway.example`,
`frontend/.env.example`, `frontend/.env.railway.example`, `infra/.env.example`.

## Що зроблено на кожному рівні

- **E:** компоненти й пропси, списки з `key`, форми, `useState`/`useEffect`, ESLint + Prettier, дерево компонентів у Mermaid.
- **D:** Next.js App Router із динамічними `[id]`/`[slug]`, 404 (`not-found.tsx`), `loading.tsx`, `error.tsx` з retry, модуль API, стани loading/error/empty, скасування запитів через `AbortSignal`.
- **C:** спільний стан через Zustand (на рівні B), власні хуки, React Hook Form + Zod із POST/PATCH/DELETE і серверними помилками, axe 0 violations, діаграма потоку даних.
- **B:** Zustand `workspace-store` із `persist`/`partialize`; Compound Components `Sheet` із Context для доступних діалогів (обґрунтування нижче).
- **A:** TanStack Query для запитів, мутацій та інвалідації; Zustand для UI-стану; memo/Profiler-оптимізації; Vitest + RTL (34 файли, 93 тести); strict TypeScript без `any`.

## Доступність (axe) і keyboard QA

`npm run qa:axe` перевіряє WCAG 2.0/2.1 A/AA, WCAG 2.2 AA та best-practice на **52
сторінках/вьюпортах** (лендінг 320–1440 px, auth, console, admin, status page):
**0 violations**. `npm run qa:keyboard` проходить основний сценарій без миші:
**21/21 перевірок**. QA-скрипти створюють тимчасові Telegram/admin-фікстури й
прибирають їх після запуску.

## Патерн рівня B — Compound Components (`Sheet`)

`src/shared/components/ui/Sheet.tsx` реалізує складений компонент `Sheet` +
`Content` / `Header` / `Title` / `Description` / `Body` / `Footer` / `Close`
через React Context. Він централізовано дає `titleId`/`descriptionId` для ARIA,
закриття по Escape, focus trap, блокування скролу й повернення фокуса. Обрано
його замість монолітного `Sheet` із пропсами, бо новий сценарій не потребує
нових пропсів і не може забути ARIA-зв'язок; ціна — більша публічна поверхня
API та тести на контекст/focus trap. Патерн використано в `CreateMonitorSheet`,
`EditMonitorSheet`, `DeleteMonitorSheet`, `StatusPageFormSheet`,
`DeleteStatusPageSheet` і admin-підтвердженнях.

## React Profiler: до і після

Вимірювання виконані на dev build React (у production-збірці React Profiler вимкнено).

- **`MonitorsPageView`:** сценарій зі 180 моніторами й 6 змінами фільтра — **180.35 ms → 4.30 ms (~42×)**. Таблицю й рядки винесено в `React.memo`, пошук дебаунситься на 250 мс (1 GET замість 4), `MonitorsSummary` рахує всі монітори.
- **Деталі сторінок:** memo-секції `MonitorOverview`, `MonitorHistorySection`, `StatusPageOverview`, `StatusPageMonitorsSection`; закриті Sheet не монтують вміст; оновлення detail через `setQueryData` без зайвого GET.
- **Адмін-панель:** component renders за commit до → після: Block sheet 122 → 13, закриття 115 → 3, payment details 81 → 12, Refund sheet 82 → 14, фоновий poll Overview 42 → 4, Refresh 63 → 12. Форми й фільтри (зміна пароля, Users/Payments/Audit, каталоговий пошук, refund reason, пошук у `MonitorToolbar`) переведено на uncontrolled/RHF-поля: ввід не робить ререндерів блоку, а перехід зі sidebar не ререндерить жоден пункт меню чи user block.
- **Лендінг і статус:** процедурний 3D-глобус без важкого GLB (ліниве завантаження, статичний fallback на мобільних), `next/image` для логотипа; `/status/[slug]` — SSR + `initialData` без skeleton + UTC-дати.
- Регресії закріплені Profiler-тестами: `AdminFilters.test.tsx`, `MonitorToolbar.test.tsx`, `AdminChangePasswordForm.test.tsx`, `navigation-path-store.test.tsx`.

## Перевірки

```bash
cd backend && uv run ruff check src tests && uv run pytest   # 144 passed
cd frontend && npm run format:check && npm run lint && npm run typecheck
npm test                                                     # 34 файли, 93 тести
npm run build
```

`qa:axe` — 0 violations (52 сторінки/вьюпорти), `qa:keyboard` — 21/21.
Публічний застосунок: <https://frontend-production-a391d57f.up.railway.app>.

## Дерево компонентів

```mermaid
flowchart TD
  RootLayout --> Providers
  Providers --> HomePage
  Providers --> LoginPage
  Providers --> SignupPage
  Providers --> ConsoleLayout
  Providers --> AdminLoginPage
  Providers --> AdminDashboardLayout
  Providers --> PublicStatusPage

  HomePage --> Header
  HomePage --> Hero
  HomePage --> Monitors
  HomePage --> Incidents
  HomePage --> StatusPageSection
  HomePage --> Pricing
  HomePage --> Faq
  HomePage --> FinalCta
  HomePage --> Footer
  Header --> HeaderNavigation
  Header --> HeaderActions
  Header --> MobileNavigationMenu
  Hero --> HeroVisual
  HeroVisual --> HologramScene
  Monitors --> LiveChecksPanel
  Monitors --> MonitoringFeatureCard["MonitoringFeatureCard × 3"]
  LiveChecksPanel --> LiveCheckRow["LiveCheckRow × 3"]
  LiveChecksPanel --> Sparkline
  Incidents --> FeaturePointItem["FeaturePointItem × 3"]
  Incidents --> TelegramMock
  TelegramMock --> TelegramMockHeader
  TelegramMock --> TelegramAlertBubble
  TelegramMock --> TelegramUserBubble
  TelegramMock --> TelegramResolvedBubble
  TelegramMock --> TelegramComposer
  StatusPageSection --> FeaturePointItem
  StatusPageSection --> StatusPreview
  StatusPreview --> StatusPreviewHeader
  StatusPreview --> StatusComponentRow["StatusComponentRow × 4"]
  StatusPreview --> StatusPreviewIncident
  Pricing --> PricingPlanCard["PricingPlanCard × 3"]
  Faq --> FaqItem["FaqItem × 5"]
  Footer --> FooterBrand
  Footer --> FooterNavigation
  Footer --> FooterLegal

  LoginPage --> AuthShell
  SignupPage --> AuthShell
  AuthShell --> OAuthForm
  OAuthForm --> GoogleLoginButton
  OAuthForm --> TelegramLoginWidget

  AdminLoginPage --> AdminLoginView
  AdminLoginView --> AdminLoginForm
  AdminDashboardLayout --> AdminShell
  AdminDashboardLayout --> AdminSessionProvider
  AdminSessionProvider --> AdminOverviewView
  AdminSessionProvider --> AdminUsersView
  AdminSessionProvider --> AdminUserDetailView
  AdminSessionProvider --> AdminPaymentsView
  AdminSessionProvider --> AdminAuditView
  AdminSessionProvider --> AdminAdminsView
  AdminSessionProvider --> AdminSystemView
  AdminSessionProvider --> AdminMonitorsView
  AdminSessionProvider --> AdminIncidentsView
  AdminSessionProvider --> AdminStatusPagesView

  AdminShell --> NavigationPathTracker
  AdminShell --> Logo
  AdminShell --> AdminNav
  AdminShell --> AdminAccountBlock
  AdminAccountBlock --> AdminUserBlock
  AdminShell --> AdminMobileHeader
  AdminShell --> AdminMobileDrawer
  AdminMobileDrawer --> AdminNav
  AdminMobileDrawer --> AdminAccountBlock
  AdminNav --> AdminNavItem["AdminNavItem × N"]
  NavigationPathTracker -.->|"pathname store (DOM className/aria-current)"| AdminNavItem

  AdminOverviewView --> AdminPageHeader
  AdminOverviewView --> AdminOverviewRefreshButton
  AdminOverviewView --> AdminOverviewKpis
  AdminOverviewKpis --> AdminKpiGrid
  AdminKpiGrid --> AdminKpiCard["AdminKpiCard × N"]
  AdminOverviewView --> AdminOverviewSystem
  AdminOverviewSystem --> AdminSystemCard
  AdminOverviewView --> AdminOverviewRecentPayments
  AdminOverviewRecentPayments --> AdminRecentPayments
  AdminOverviewView --> AdminOverviewRecentAudit
  AdminOverviewRecentAudit --> AdminRecentAudit

  AdminUsersView --> AdminPageHeader
  AdminUsersView --> AdminUsersSearchResults
  AdminUsersSearchResults --> AdminUsersFilters
  AdminUsersSearchResults --> AdminUsersResults
  AdminUsersResults --> AdminUsersTable
  AdminUsersTable --> AdminUserRow["AdminUserRow × N"]
  AdminUsersResults --> AdminPagination
  AdminUsersView --> AdminUserBlockSheet
  AdminUsersView --> AdminUserDeleteSheet
  AdminUserBlockSheet --> AdminConfirmSheet
  AdminUserDeleteSheet --> AdminConfirmSheet

  AdminUserDetailView --> AdminUserDetailHeader
  AdminUserDetailView --> AdminUserProfileCard
  AdminUserDetailView --> AdminUserSubscriptionCard
  AdminUserDetailView --> AdminUserPaymentsSection
  AdminUserPaymentsSection --> AdminUserPaymentsCard
  AdminUserDetailView --> AdminUserBlockSheet
  AdminUserDetailView --> AdminUserDeleteSheet

  AdminPaymentsView --> AdminPageHeader
  AdminPaymentsView --> AdminPaymentsSearchResults
  AdminPaymentsSearchResults --> AdminPaymentsFilters
  AdminPaymentsSearchResults --> AdminPaymentsResults
  AdminPaymentsResults --> AdminPaymentsTable
  AdminPaymentsResults --> AdminPagination
  AdminPaymentsView --> AdminPaymentDetailSheet
  AdminPaymentsView --> AdminRefundSheet
  AdminRefundSheet --> AdminConfirmSheet

  AdminAuditView --> AdminPageHeader
  AdminAuditView --> AdminAuditSearchResults
  AdminAuditSearchResults --> AdminAuditFilters
  AdminAuditSearchResults --> AdminAuditResults
  AdminAuditResults --> AdminAuditTable
  AdminAuditResults --> AdminPagination

  AdminAdminsView --> AdminPageHeader
  AdminAdminsView --> AdminAdminsContent
  AdminAdminsContent --> AdminAdminsList
  AdminAdminsContent --> AdminCreateForm
  AdminAdminsContent --> AdminChangePasswordForm
  AdminAdminsView --> AdminDeleteAdminSheet
  AdminDeleteAdminSheet --> AdminConfirmSheet

  AdminSystemView --> AdminPageHeader
  AdminSystemView --> AdminSystemCard

  AdminMonitorsView --> AdminPageHeader
  AdminMonitorsView --> AdminMonitorsSearch
  AdminMonitorsSearch --> AdminSimpleSearch
  AdminMonitorsSearch --> AdminMonitorsResults
  AdminMonitorsResults --> AdminMonitorsTable
  AdminIncidentsView --> AdminPageHeader
  AdminIncidentsView --> AdminIncidentsSearch
  AdminIncidentsSearch --> AdminSimpleSearch
  AdminIncidentsSearch --> AdminIncidentsResults
  AdminIncidentsResults --> AdminIncidentsTable
  AdminStatusPagesView --> AdminPageHeader
  AdminStatusPagesView --> AdminStatusPagesSearch
  AdminStatusPagesSearch --> AdminSimpleSearch
  AdminStatusPagesSearch --> AdminStatusPagesResults
  AdminStatusPagesResults --> AdminStatusPagesTable

  ConsoleLayout --> ConsoleShell
  ConsoleLayout --> MonitorsPageView
  ConsoleLayout --> MonitorDetailView
  ConsoleLayout --> IncidentsPageView
  ConsoleLayout --> IncidentDetailView
  ConsoleLayout --> StatusPagesPageView
  ConsoleLayout --> StatusPageDetailView
  ConsoleLayout --> BillingPageView
  ConsoleLayout --> SettingsPageView

  ConsoleShell --> NavigationPathTracker
  ConsoleShell --> ConsoleNav
  ConsoleShell --> ConsoleAccountBlock
  ConsoleAccountBlock --> UserBlock
  ConsoleShell --> ConsoleMobileHeader
  ConsoleShell --> ConsoleMobileDrawer
  ConsoleMobileDrawer --> ConsoleNav
  ConsoleMobileDrawer --> ConsoleAccountBlock
  ConsoleShell --> CreateMonitorSheet
  CreateMonitorSheet --> Sheet
  Sheet --> CreateMonitorForm
  ConsoleNav --> Logo
  ConsoleNav --> ConsoleNavItem["ConsoleNavItem × N"]
  NavigationPathTracker -.->|"pathname store (DOM className/aria-current)"| ConsoleNavItem

  MonitorsPageView --> MonitorsHeader
  MonitorsPageView --> MonitorsSummary
  MonitorsSummary --> StatCard["StatCard × 3"]
  MonitorsPageView --> MonitorToolbar
  MonitorsPageView --> MonitorsListSection
  MonitorsListSection --> MonitorTable
  MonitorTable --> MonitorRow["MonitorRow × N"]

  MonitorDetailView --> MonitorDetailLoading
  MonitorDetailView --> MonitorDetailError
  MonitorDetailView --> MonitorOverview
  MonitorDetailView --> MonitorHistorySection
  MonitorDetailView --> MonitorIncidentsSection
  MonitorOverview --> MonitorStatsGrid
  MonitorOverview --> EditMonitorSheet
  MonitorOverview --> DeleteMonitorSheet
  EditMonitorSheet --> EditMonitorForm
  MonitorHistorySection --> MonitorStatsCard
  MonitorHistorySection --> MonitorChecksCard

  IncidentsPageView --> IncidentsHeader
  IncidentsPageView --> IncidentsToolbar
  IncidentsPageView --> IncidentsListSection
  IncidentsListSection --> IncidentCard["IncidentCard × N"]
  IncidentDetailView --> IncidentDetailLoading
  IncidentDetailView --> IncidentDetailError
  IncidentDetailView --> IncidentDetailHeader
  IncidentDetailView --> IncidentTimelineSection
  IncidentDetailView --> IncidentUpdateSection
  IncidentTimelineSection --> IncidentTimeline
  IncidentUpdateSection --> IncidentUpdateForm

  StatusPagesPageView --> StatusPagesHeader
  StatusPagesPageView --> StatusPagesListSection
  StatusPagesListSection --> StatusPageCard["StatusPageCard × N"]
  StatusPagesPageView --> StatusPageFormSheet
  StatusPageFormSheet --> StatusPageForm
  StatusPageDetailView --> StatusPageDetailLoading
  StatusPageDetailView --> StatusPageDetailError
  StatusPageDetailView --> StatusPageOverview
  StatusPageDetailView --> StatusPageMonitorsSection
  StatusPageOverview --> StatusPageHeader
  StatusPageOverview --> StatusPageDetailsCard
  StatusPageOverview --> StatusPageFormSheet
  StatusPageOverview --> DeleteStatusPageSheet
  StatusPageMonitorsSection --> StatusPageMonitorsList
  StatusPageMonitorsSection --> StatusPageAddMonitorForm
  StatusPageForm --> StatusPageTitleField
  StatusPageForm --> StatusPageSlugField
  StatusPageForm --> StatusPageDescriptionField
  StatusPageForm --> StatusPageVisibilityField
  StatusPageForm --> StatusPageFormActions

  BillingPageView --> BillingPageHeader
  BillingPageView --> BillingNotice
  BillingPageView --> BillingErrorAlert
  BillingPageView --> BillingCheckoutBanner
  BillingCheckoutBanner --> BillingCheckoutActions
  BillingPageView --> BillingStatusSkeleton
  BillingPageView --> CurrentPlanCard
  CurrentPlanCard --> CurrentPlanHeader
  CurrentPlanCard --> CurrentPlanStats
  CurrentPlanStats --> CurrentPlanStat["CurrentPlanStat × 4"]
  BillingPageView --> BillingPlansSection
  BillingPlansSection --> BillingPlansGrid
  BillingPlansGrid --> BillingPlanCard["BillingPlanCard × 3"]
  BillingPlanCard --> BillingPlanPrice
  BillingPlanCard --> BillingPlanFeatureList
  SettingsPageView --> TelegramAlertsCard
  TelegramAlertsCard --> TelegramConnectedPanel
  TelegramAlertsCard --> TelegramDisconnectedPanel
  PublicStatusPage --> PublicStatusPageView
  PublicStatusPageView --> PublicStatusPageHeader
  PublicStatusPageView --> PublicStatusPageHero
  PublicStatusPageView --> OverallStatusCard
  PublicStatusPageView --> PublicActiveIncidentsSection
  PublicActiveIncidentsSection --> PublicIncidentCard["PublicIncidentCard × N"]
  PublicStatusPageView --> PublicMonitorsSection
  PublicMonitorsSection --> PublicMonitorCard["PublicMonitorCard × N"]
  PublicStatusPageView --> PublicStatusPageFooter
  PublicStatusPageView --> PublicStatusPageLoading
  PublicStatusPageView --> PublicStatusPageError

  classDef heavy fill:#7c2d12,stroke:#fb923c,color:#fff7ed;
  classDef memo fill:#052e16,stroke:#22c55e,color:#f0fdf4;
  classDef stateMemo fill:#713f12,stroke:#22c55e,color:#fefce8;
  classDef state fill:#713f12,stroke:#facc15,color:#fefce8;

  class MonitorTable,MonitorRow,MonitorChecksCard,MonitorStatsCard,IncidentsPageView,AdminUsersTable,AdminPaymentsTable,AdminAuditTable heavy;
  class MonitorsHeader,MonitorsSummary,MonitorsListSection,MonitorOverview,MonitorHistorySection,MonitorIncidentsSection,MonitorStatsGrid,IncidentCard,IncidentDetailHeader,IncidentTimelineSection,IncidentUpdateSection,StatusPageCard,StatusPageOverview,StatusPageDetailsCard,StatusPageMonitorsSection,StatusPageMonitorsList,StatusPageAddMonitorForm,OverallStatusCard,PublicIncidentCard,PublicMonitorCard,TelegramConnectedPanel,TelegramDisconnectedPanel,ConsoleNav,AdminNav,ConsoleNavItem,AdminNavItem,ConsoleAccountBlock,AdminAccountBlock,Logo,AdminPageHeader,AdminUsersFilters,AdminPaymentsFilters,AdminAuditFilters,AdminSimpleSearch,AdminChangePasswordForm,AdminCreateForm memo;
  class AdminShell,ConsoleShell,AdminUsersSearchResults,AdminPaymentsSearchResults,AdminAuditSearchResults stateMemo;
  class CreateMonitorForm,EditMonitorForm,IncidentUpdateForm,StatusPageForm,AdminLoginView,AdminRefundSheet,AdminMonitorsSearch,AdminIncidentsSearch,AdminStatusPagesSearch state;
```

## Потік даних

```mermaid
flowchart TD
  Zustand[("Zustand workspace-store<br/>monitorStatus · monitorQuery<br/>recentlyViewed · createMonitorOpen")]
  Storage[("localStorage<br/>incidentflow-workspace")]
  QueryCache[("TanStack Query cache<br/>monitors · incidents · status-pages · telegram · billing · admin")]
  API[("FastAPI /api/*<br/>PostgreSQL · Redis")]

  ConsoleLayout -->|"user"| ConsoleShell
  ConsoleLayout -.->|"GET /users/me/ (server fetch)"| API
  ConsoleLayout -->|"route page"| MonitorsPageView
  ConsoleLayout -->|"route page"| MonitorDetailView
  ConsoleShell -->|"user"| ConsoleAccountBlock
  ConsoleAccountBlock -.->|"POST /users/logout/"| API

  AdminDashboardLayout -->|"admin"| AdminShell
  AdminDashboardLayout -->|"admin"| AdminSessionProvider
  AdminDashboardLayout -.->|"GET /admin/me (server fetch)"| API
  AdminLoginView -.->|"POST /admin/login/"| API
  AdminSessionProvider -->|"admin via context"| AdminOverviewView
  AdminShell -->|"admin"| AdminAccountBlock
  AdminAccountBlock -.->|"POST /admin/logout/"| API
  QueryCache -->|"admin queries"| AdminOverviewView
  QueryCache -->|"users list (via AdminUsersResults)"| AdminUsersSearchResults
  QueryCache -->|"payments (via AdminPaymentsResults)"| AdminPaymentsSearchResults
  QueryCache -->|"audit (via AdminAuditResults)"| AdminAuditSearchResults
  QueryCache -->|"admin queries"| AdminAdminsView
  QueryCache -->|"read-only catalog (via Results)"| AdminMonitorsSearch
  QueryCache -->|"read-only catalog (via Results)"| AdminIncidentsSearch
  QueryCache -->|"read-only catalog (via Results)"| AdminStatusPagesSearch
  AdminUsersView -->|"isOwner, actions"| AdminUsersSearchResults
  AdminUsersSearchResults -->|"filters, skip"| AdminUsersResults
  AdminPaymentsView -->|"isOwner, actions"| AdminPaymentsSearchResults
  AdminPaymentsSearchResults -->|"filters, skip"| AdminPaymentsResults
  AdminAuditView -->|"wrapper"| AdminAuditSearchResults
  AdminAuditSearchResults -->|"filters, skip"| AdminAuditResults
  AdminMonitorsView -->|"wrapper"| AdminMonitorsSearch
  AdminMonitorsSearch -->|"search"| AdminMonitorsResults
  AdminIncidentsView -->|"wrapper"| AdminIncidentsSearch
  AdminIncidentsSearch -->|"search"| AdminIncidentsResults
  AdminStatusPagesView -->|"wrapper"| AdminStatusPagesSearch
  AdminStatusPagesSearch -->|"search"| AdminStatusPagesResults
  AdminOverviewView -.->|"overview/system/audit/payments"| QueryCache
  AdminUsersView -.->|"block/delete + invalidate"| QueryCache
  AdminUserDetailView -.->|"user, payments, update/delete"| QueryCache
  AdminPaymentsView -.->|"payments, refund + invalidate"| QueryCache
  AdminAdminsView -.->|"admins list/create/delete/password"| QueryCache
  AdminMonitorsResults -.->|"adminKeys.monitors"| QueryCache
  AdminIncidentsResults -.->|"adminKeys.incidents"| QueryCache
  AdminStatusPagesResults -.->|"adminKeys.status-pages"| QueryCache

  BillingPageView -.->|"me/plans queries + checkout mutation"| QueryCache
  QueryCache -->|"plan, subscription, limits"| BillingPageView

  Zustand -->|"recentlyViewed"| ConsoleNav
  Zustand -->|"createMonitorOpen"| CreateMonitorSheet
  Zustand -->|"monitorStatus, monitorQuery (applied after debounce)"| MonitorsListSection
  Zustand -->|"monitorStatus, monitorQuery, resetCount"| MonitorToolbar
  ConsoleNav -.->|"openCreateMonitor"| Zustand
  MonitorsHeader -.->|"openCreateMonitor"| Zustand
  ConsoleMobileHeader -.->|"openCreateMonitor"| Zustand
  MonitorsListSection -.->|"openCreateMonitor"| Zustand
  CreateMonitorSheet -.->|"setCreateMonitorOpen"| Zustand
  MonitorToolbar -.->|"setMonitorStatus / setMonitorQuery (250ms debounce)"| Zustand
  MonitorDetailView -.->|"rememberMonitor"| Zustand
  MonitorOverview -.->|"forgetMonitor (after delete)"| Zustand
  Zustand -.->|"persist(partialize)"| Storage

  MonitorsPageView -->|"header"| MonitorsHeader
  MonitorsPageView -->|"summary"| MonitorsSummary
  MonitorsListSection -->|"filtered monitors"| MonitorTable
  MonitorTable -->|"monitor"| MonitorRow["MonitorRow × N"]
  QueryCache -->|"all monitors (summary counts)"| MonitorsSummary
  QueryCache -->|"filtered monitors, loading/error state"| MonitorsListSection
  CreateMonitorForm -.->|"POST /monitors + invalidate lists"| QueryCache

  MonitorDetailView -->|"monitorId"| MonitorOverview
  MonitorDetailView -->|"monitorId"| MonitorHistorySection
  MonitorDetailView -->|"monitorId"| MonitorIncidentsSection
  MonitorOverview -->|"monitor"| MonitorStatsGrid
  MonitorOverview -->|"monitor"| EditMonitorSheet
  MonitorOverview -->|"monitor"| DeleteMonitorSheet
  EditMonitorSheet -->|"monitor"| EditMonitorForm
  MonitorHistorySection -->|"monitorId, range"| MonitorStatsCard
  MonitorHistorySection -->|"monitorId, range"| MonitorChecksCard
  QueryCache -->|"monitor, checks, stats, incidents"| MonitorDetailView
  QueryCache -->|"monitor"| MonitorOverview
  EditMonitorForm -.->|"PATCH /monitors/:id + setQueryData"| QueryCache
  DeleteMonitorSheet -.->|"DELETE /monitors/:id"| QueryCache

  IncidentDetailView -->|"updates"| IncidentTimeline
  IncidentDetailView -->|"incidentId, currentStatus"| IncidentUpdateForm
  QueryCache -->|"incident, updates"| IncidentDetailView
  IncidentUpdateForm -.->|"POST /incidents/:id/updates"| QueryCache

  StatusPageDetailView -->|"page"| StatusPageOverview
  StatusPageDetailView -->|"pageId, monitorIds (memo by value)"| StatusPageMonitorsSection
  StatusPageOverview -->|"page"| StatusPageDetailsCard
  StatusPageOverview -->|"page"| StatusPageFormSheet
  StatusPageOverview -->|"page"| DeleteStatusPageSheet
  StatusPageFormSheet -->|"page"| StatusPageForm
  QueryCache -->|"page, monitors"| StatusPageDetailView
  StatusPageFormSheet -.->|"POST / PATCH /status-pages"| QueryCache
  StatusPageMonitorsSection -.->|"attach / detach monitor"| QueryCache

  PublicStatusPage -.->|"GET /public/status/:slug (server fetch, revalidate 30)"| API
  API -.->|"SSR page HTML / 404"| PublicStatusPage
  PublicStatusPage -->|"slug, initialPage"| PublicStatusPageView
  PublicStatusPageView -.->|"initialData / refetch 30s"| QueryCache
  PublicStatusPageView -->|"monitors"| OverallStatusCard
  PublicStatusPageView -->|"active_incidents"| PublicIncidentCard
  PublicStatusPageView -->|"monitors"| PublicMonitorCard

  QueryCache -.->|"queryFn / mutations: fetch /api/*"| API
  API -->|"JSON responses"| QueryCache

  MonitorHistorySection["local state: range"]
  MonitorOverview["local state: edit/delete sheet + feedback"]
  MonitorToolbar["uncontrolled input + 250ms debounce ref"]
  EditMonitorForm["local state: RHF + Zod"]
  AdminLoginView["local state: RHF + Zod"]
  AdminUsersSearchResults["local state: filters + skip; uncontrolled form"]
  AdminPaymentsSearchResults["local state: filters + skip; uncontrolled form"]
  AdminAuditSearchResults["local state: filters + skip; uncontrolled form"]
  AdminMonitorsSearch["local state: search; uncontrolled input"]
  AdminIncidentsSearch["local state: search; uncontrolled input"]
  AdminStatusPagesSearch["local state: search; uncontrolled input"]
  AdminChangePasswordForm["local state: RHF + Zod (uncontrolled fields)"]
  AdminRefundSheet["local state: error/pending; uncontrolled reason"]

  classDef store fill:#0c4a6e,stroke:#38bdf8,color:#e0f2fe;
  classDef heavy fill:#7c2d12,stroke:#fb923c,color:#fff7ed;
  classDef memo fill:#052e16,stroke:#22c55e,color:#f0fdf4;
  classDef stateMemo fill:#713f12,stroke:#22c55e,color:#fefce8;
  classDef state fill:#713f12,stroke:#facc15,color:#fefce8;

  class Zustand,Storage,QueryCache,API store;
  class MonitorTable,MonitorRow,MonitorChecksCard,MonitorStatsCard,AdminUsersTable,AdminPaymentsTable,AdminAuditTable heavy;
  class MonitorsHeader,MonitorsSummary,MonitorsListSection,MonitorIncidentsSection,StatusPageDetailsCard,OverallStatusCard,PublicIncidentCard,PublicMonitorCard,TelegramConnectedPanel,TelegramDisconnectedPanel,ConsoleNav,ConsoleAccountBlock,AdminAccountBlock,MonitorToolbar memo;
  class MonitorHistorySection,MonitorOverview,StatusPageOverview,StatusPageMonitorsSection,AdminShell,ConsoleShell,AdminUsersSearchResults,AdminPaymentsSearchResults,AdminAuditSearchResults stateMemo;
  class CreateMonitorForm,EditMonitorForm,IncidentUpdateForm,StatusPageForm,AdminLoginView,AdminMonitorsSearch,AdminIncidentsSearch,AdminStatusPagesSearch,AdminChangePasswordForm,AdminRefundSheet state;
```

## Використання AI

AI-агент OpenCode на базі моделі **DeepSeek V4.1 Flash 1214** використовувався
для ідей, планування, рев'ю та консультацій з окремими технічними рішеннями й
частинами реалізації.

Основну роботу над проєктом і фінальні рішення щодо функціональності я
виконував самостійно, а AI-агент залишався допоміжним інструментом на окремих
етапах. Перевірку результатів і запуск тестів також брав на себе. Уся логіка
перевірена тестами, lint, typecheck, production build, axe і keyboard QA.
