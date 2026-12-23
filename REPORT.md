# Report

## 1. The link

**https://wafa-lgtm.github.io/portfolio/**

**Not live yet.** The site is finished, and GitHub builds and tests it without errors. It cannot be published until you switch on GitHub Pages, and only you can do that.

## 2. What you must do

**Put the site online (about one minute):**

1. Open https://github.com/wafa-lgtm/portfolio/settings/pages
2. Under **Build and deployment**, find **Source** and choose **GitHub Actions**.
3. Open https://github.com/wafa-lgtm/portfolio/actions and click the first run in the list.
4. Click **Re-run jobs**, then **Re-run all jobs**. After about two minutes the link works.

**Hide your email address on GitHub:**

The first commit, which GitHub made when you created this repository, shows your personal email address. My commits do not. Removing it would mean rewriting the history, which you asked me not to do.

1. Open https://github.com/settings/emails and tick **Keep my email addresses private**. This protects future commits.
2. If you want to remove the old one too, ask for it: the history of this repository would be rewritten once.

## 3. What I decided without you

- **The build brief is not in this repository.** The repository is public, and the brief has notes that are meant for you only.
- **One sentence changed.** The study sites text said that every site has quizzes. The web development pages have hints and hidden solutions, not quizzes. It now says "practice with explained answers".
- **Private apps are shown with real screenshots and invented data.** ScholarshipOS ran on a test machine with an empty database. MoallemGrade's screens were opened without its server, so the marks in the picture were typed in by me, not read by AI. FocusFlow ran without signing in.
- **The home page has a colour key.** Each main project keeps one colour everywhere, and "Start here" points to the study sites.
- **A private project cannot have a link.** The check refuses it, so you cannot publish one by accident.
- **No email and no CV button,** as you asked.

## 4. What I checked, and what I could not

Tested on a local copy of the site, in Chromium:

- Every page at 360, 768 and 1440 pixels: nothing cut, no overflow, no broken picture
- Two rounds of visual review, with five fixes each (see `PROGRESS.md`)
- Keyboard only, JavaScript off, and reduced motion
- Automatic accessibility check (axe) on every page: no problem found
- A broken `projects.json`, and 17 other automatic tests. A mistake stops the build with a clear message
- The steps in `HOW_TO_ADD_A_PROJECT.md`, with a sample project and a sample subject, then removed
- Weight of the home page on first load: 270 to 420 KB, depending on the screen
- Files and git history searched for secrets, private addresses, names and marks: only the email above
- All seven live project sites open, and the eight code repositories exist and are public

Not checked:

- **The published site,** because it is not online yet
- **The LinkedIn link and the GitHub pages in a browser:** the network here blocks them. Please click them once
- **Safari, Firefox and a real phone**

## 5. Facts to confirm

- **Your degree.** The site says "Computer Science (ISIL track)". Your GitHub profile says "computer science engineering". Use the same words in both places and in your applications.
- **Module name.** The site says "Advanced Web Development". That project's README says "Advanced Web Programming".
- **Your GitHub profile is out of date.** It says that the cybersecurity academy and the web development site are "not public yet", but both are online.
- **"My part" on each project page.** I wrote these from your READMEs. Read them and check that they sound like you.
- All numbers on the site match the READMEs. I also counted or re-ran some of them: 14 code missions, 49 words and 72 levels, 16 tests in the e-invoicing module.

## 6. What you can add later

Study goal for the Master's, language certificate, competition results, comments from classmates, a CV, a professional email, and new study sites. `HOW_TO_ADD_A_PROJECT.md` explains how to add projects, a CV and an email.

## 7. How to approve the site

Until you approve it, the site asks search engines not to list it. Anyone with the link can still open it.

When you are happy, open `content/site.json`, change `"approved": false` to `"approved": true`, and commit.
