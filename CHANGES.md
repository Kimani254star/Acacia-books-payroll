# Acacia Payroll changes (7 Dec 2026)

- Home page: removed the embedded landing page from acacia-books.vercel.app (404 DEPLOYMENT_NOT_FOUND). The app's own home page with Log in / Create account shows instead. The Supabase connection is untouched.
- New Payroll Dashboard in the same format as the Inventory and CRM dashboards: greeting, 7D / 30D / 90D / 12M / Custom range (starts on 12M, as pay runs are monthly), Export (pay runs in the period as CSV) and Run payroll buttons, lime Gross payroll card, Active employees, Net pay (with trend line) and Statutory dues cards, Payroll cost chart (this period vs previous), dark Payroll by department panel with a "Payroll ready" % (employees with bank details and KRA PIN), Needs attention, Recent pay runs, Top earners, Operations overview and Quick actions.
- The old dashboard code is kept in script.js as a fallback (viewDashboardClassic) and is only used if acacia-pdash.js fails to load.
- Sidebar text: the Appearance sidebar text colour (or the automatic dark/light one) now overrides other stylesheet colours, so a light sidebar no longer shows pale, unreadable menu text.
- Files changed: index.html, script.js (dashboard hook), acacia-appearance.js, sw.js (cache v2). New: acacia-pdash.js.
- Employees, Run payroll, Pay runs, Payslips, Statutories, Reports, Settings are untouched.
- Not tested against a live Supabase company: open the dashboard with real pay runs before deploying.
- The sidebar Meet shortcut (acacia-meet.vercel.app) and the Inventory shortcut (inventory-navy-zeta.vercel.app) point at Vercel addresses; if either shows the same 404, tell me and I will repoint it.

## Landing fix and full amounts (8 Dec 2026)
- index.html still loaded the landing page from acacia-books.vercel.app (404 DEPLOYMENT_NOT_FOUND) over the whole app. It is removed now, so the app's own home page with Log in / Create account shows.
- The dashboard now shows full amounts (for example KES 166,000,000 instead of 166M) in the cards, lists and panels. Chart axis labels stay short (K / M). Card numbers are slightly smaller and the trend lines are a faint background so long figures fit.
- Files changed: index.html, script.js, sw.js (cache v6).

## Dashboard period filter
- The 7D/30D/90D/12M/Custom pills on the Payroll dashboard are now a dropdown: This financial year, Last financial year, Year to date, This month, Last month, This quarter, Last quarter, Last 30 days, Last 90 days, Last 12 months, This week, Today, All time, Custom range. From/To dates beside it show the selected range; editing them switches to Custom range.
- Financial year starts in October unless state.settings.fiscalStartMonth (1-12) or fiscalYear (month name) is set; quarters follow the financial year. Default stays Last 12 months.
- Files changed: script.js (DZ dashboard), sw.js (cache bump).

## Font picker (16 Dec 2026)
- Appearance > Font now lists your fonts grouped by first letter (A, B, C ... Y) as dropdown headings, plus Site default at the top.
- Web fonts load from Google Fonts only for the ones that need it (Inter, Lato, Merriweather, Montserrat, Noto Sans/Serif, Nunito, Open Sans, Playfair Display, Poppins, Quicksand, Roboto, Roboto Mono). The rest use the fonts installed on the device.
- Files changed: acacia-appearance.js, sw.js (cache version).
