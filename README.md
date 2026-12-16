# Storhamar 2015 – trening

Enkel app for å nivådele hockeytreninger: registrer oppmøte, vurder spillere (1–10) og del inn i jevne lag eller nivådelte lag (gul/blå og hvit/svart).

**Personvern:** Kun fornavn ligger i koden. Vurderinger, oppmøte og treninger lagres bare i nettleseren (localStorage). Deling skjer via lenke der innholdet ligger i URL-fragmentet (`#del=…`), som aldri sendes til serveren.

## Utvikling

```bash
npm install
npm run dev
```

## Deploy

Push til `main` bygger og publiserer til GitHub Pages via `.github/workflows/deploy.yml`.
Engangsoppsett: *Settings → Pages → Source: GitHub Actions*.
