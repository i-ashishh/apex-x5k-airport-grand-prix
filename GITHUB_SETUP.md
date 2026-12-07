# GitHub & GitHub Pages Deployment Setup

1. Create a new repository named `apex-x5k-airport-grand-prix`.
2. Push this project directory to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial release: APEX FORGE // X5K AIRPORT GRAND PRIX"
   git branch -M main
   git remote add origin https://github.com/<your-username>/apex-x5k-airport-grand-prix.git
   git push -u origin main
   ```
3. In GitHub repository **Settings → Pages**, set **Source** to **GitHub Actions**.
4. The included `.github/workflows/deploy.yml` workflow will automatically run `npm install`, `npm test`, `npm run build`, and publish `./dist` to GitHub Pages (`vite.config.js` uses `base: './'`).
