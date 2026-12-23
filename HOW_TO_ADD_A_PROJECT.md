# How to add a project

You can do this on github.com, from a phone or a computer. Only people who can edit this repository can do it.

**This repository is public.** Do not put private information or drafts in it, even for a minute. Old versions stay visible.

## 1. Add a picture (optional)

1. Open the `images` folder on github.com.
2. Choose **Add file**, then **Upload files**.
3. Pick your picture. Use a simple name with small letters, such as `my-project.png`. A width of about 1600 pixels and a size under 400 KB is best.
4. Choose **Commit changes**.

Look at the picture first: no real names, emails, codes or addresses.

## 2. Add the project

1. Open `content/projects.json` and press the pencil (**Edit this file**).
2. Find this line near the top:

   ```
   "projects": [
   ```

3. Paste this block just **after** that line, then change the words:

   ```json
       {
         "id": "my-new-project",
         "title": "My new project",
         "summary": "What it does, in one or two short sentences.",
         "status": "live",
         "section": "more",
         "order": 10
       },
   ```

4. Choose **Commit changes**.

Keep the comma after the last `}`. The site updates by itself in about two minutes.

## What the fields mean

These six are required:

| Field | What to write |
|---|---|
| `id` | A short name for the address: small letters, numbers, hyphens. No two projects can share one |
| `title` | The name people see |
| `summary` | One to three sentences |
| `status` | `live`, `private`, `paused` or `in-progress` |
| `section` | `featured` (large, with its own page), `more` (small) or `business` (text only) |
| `order` | A number. Smaller numbers come first |

These are optional. Leave out the ones you do not need:

| Field | What to write |
|---|---|
| `image` and `imageAlt` | The file name in `images`, and one sentence that describes the picture. Always use both |
| `caption` | A sentence under the picture on the project's page |
| `demo`, `code` | Links that start with `https://`. A `private` project cannot have links |
| `label` | Replaces the status text, for example `"Working prototype"` |
| `note` | A small line, for example `"The source is private."` |

These are used by `featured` projects:

| Field | What to write |
|---|---|
| `short` | A few words for the colour key at the top of the home page |
| `highlight` | The words of the summary to mark with the highlighter. Copy them exactly |
| `color` | `yellow`, `green`, `blue`, `pink`, `orange` or `teal` |
| `facts` | A list of short facts |
| `problem`, `built`, `howItWorks`, `myRole`, `improve` | The sections of the project's page. Write one text, or a list: `["First.", "Second."]` |
| `tags` | A list of tools, for example `["Python", "Flask"]` |
| `gallery` | More pictures: `[{ "image": "a.png", "alt": "What it shows", "caption": "A sentence" }]` |

## Add a study subject

In the same file, find `"subjects": [` near the end and paste this just after it:

```json
    {
      "id": "my-subject",
      "title": "My subject",
      "summary": "What is inside, in one sentence.",
      "demo": "https://wafa-lgtm.github.io/my-subject-revision/",
      "code": "https://github.com/wafa-lgtm/my-subject-revision",
      "order": 5
    },
```

You can add `image` and `imageAlt` too.

## If something is wrong

Open the **Actions** tab. A red cross means that the site was **not** changed and the old version is still online. Open the red run to read what to fix. For example:

> Project "my-new-project", field "status": "finished" is not allowed. Choose one of: live, private, paused, in-progress.

Edit the file again, fix that line, and commit.

## Change other things

Everything else is in `content/site.json`: the introduction, the about section, links, the quiz.

- **Show the site in Google:** change `"approved": false` to `"approved": true`.
- **Add a CV:** create a folder called `files`, upload the PDF there, then write its name: `"cv": "wafaa-berbache-cv.pdf"`. The CV is public, so leave out your phone number and address.
- **Add an email:** write it between the quotes of `"email": ""`.
