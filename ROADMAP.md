# Portfolio roadmap

From a review on 31 Dec 2026, using Vercel's Web Interface Guidelines skill and Lighthouse
(performance 91, accessibility 92, best practices 100).

## Step 1: make it public and focused
- [ ] Public link: make the GitHub repo public (turns on the Pages workflow) or deploy the zip to Netlify
- [x] Remove the calorie counter
- [x] Remove the focus timer
- [x] Remove the widget draft: it only ran inside the Claude app (still in git history)
- [x] Replace sample data with a short first-run setup: pick your city, pick 2 or 3 habits
- [x] Export and import a JSON backup in Settings
- [x] Accessibility: give the bottom nav buttons names screen readers can read on phones, add a `<main>` landmark
- [x] Food sheet: `overscroll-behavior: contain`
- [x] Serve fonts from the app instead of Google Fonts (blocks first paint by about 0.85 s)
- [x] Quran text: 47 words in the verses and duas showed the wrong tanween mark; now encoded as U+08F0, U+08F1, U+08F2, which Amiri Quran expects

## Step 2: code a reviewer can read
- [ ] Split `public/app.js` into readable files: storage and sync, one file per screen (prayer maths done)
- [ ] Format and comment the code
- [x] Unit tests: prayer times against reference times for nine cities, Islamic year and kept-day rules
- [ ] Compare Gulf times with official timetables: Aladhan's Dubai times put Dhuhr and Maghrib 3 minutes later than the app, and Qatar and Kuwait have their own methods
- [ ] One Playwright smoke test, run in GitHub Actions on every push

## Step 3: presentation
- [ ] README with screenshots and a GIF
- [ ] Short case study: the problem, offline-first, on-device prayer maths, why no framework, how Quran text was sourced
- [ ] TikTok script and demo recording

## Skills
- Recommended: `npx skills add vercel-labs/agent-skills@web-design-guidelines`
- For step 2: anthropics/skills `webapp-testing`
- For polish: anthropics/skills `frontend-design`
