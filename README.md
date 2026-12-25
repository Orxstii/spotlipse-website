# Spotlipse website

- `prototype/`: the website. Every merge to `main` builds it and puts it live (`.github/workflows/publish.yml`).
- `index.html`: the previous website, kept as it was.
- `media/`: pictures and films used by both.

## First-time setup

In the repo on GitHub: Settings → Pages → Build and deployment → Source → **GitHub Actions**.
If a merge happened before that, open Actions → Publish website → Run workflow.

## Using your own domain

Settings → Pages → Custom domain, then follow the DNS steps shown there. Run the workflow once more afterwards, so the
page's addresses match the new domain.

## Going back to the previous website

Settings → Pages → Source → **Deploy from a branch** → `main`, `/ (root)`.
