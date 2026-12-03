# Glossary

Tailspin Toys is a crowdfunding site for games with a developer theme.

- **Game**: a project seeking funding. Has a title, description, star rating,
  one category and one publisher (`games` table).
- **Publisher**: the studio behind a game (`publishers` table).
- **Category**: a game's genre (`categories` table).
- **Star rating**: a game's 0–5 rating (`games.star_rating`).
- **Catalog**: the full set of games, seeded from `db/games.csv` and exported
  to `db/catalog.json` by `npm run db:export`.
