# Upload these files to GitHub

## Option A — Upload the ZIP through GitHub website
1. Download and extract `event-rsvp-platform.zip` on your computer.
2. Open https://github.com/saboaua/event-rsvp-platform
3. Select **Add file → Upload files**.
4. Drag the extracted files and folders into the upload area. Make sure you upload the contents of the folder, not an extra nested `event-rsvp-platform` folder.
5. Enter commit message: `Add initial Event RSVP platform foundation`.
6. Select **Commit changes**.

## Option B — Git command line
Extract the ZIP, open a terminal in the extracted folder, and run:

```bash
git init
git add .
git commit -m "Add initial Event RSVP platform foundation"
git branch -M main
git remote add origin https://github.com/saboaua/event-rsvp-platform.git
git push -u origin main
```

If the repository already has commits, clone it first and copy these files into the cloned folder instead of running `git init`.

## Run locally

```bash
npm install
npm run dev
```
