# `social` branch: media for Shavit's social posts

This branch holds only the images and videos used in posts on TikTok @shavitapp and
Instagram @shavitcoolfriend. A Cloudflare Pages project (`shavit-social`) publishes it, so
Buffer can fetch the files by URL.

- Made by `npm run social:shots` on `main`. **Demo data only**: never real records, names or photos.
- One folder per post: `media/YYYY-MM-DD-short-name/`.
- No app code lives here, and nothing here is merged into `main`.
- Cloudflare Pages (project `shavit`) builds this branch as a preview at https://social.shavit.pages.dev; `npm run build` only copies the files.
