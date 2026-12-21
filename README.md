# Setting up the new format

Back up your website folder first.

1. Copy these files over your site, keeping the folders.
   - The three files in `status-pages/` replace your qualified, eliminated and wildcard pages
     wherever those live now (don't upload the folder itself).
   - If your home page is called `index.html`, rename `home.html` to match.
2. Open `admin.html` on your computer. Put the girls in groups 1-4.
   Download `season-data.js` into `scripts/`.
3. On the admin Images tab, download and run the image copy script.
4. Run `supabase-setup.sql` (see SUPABASE-GUIDE.md).
5. Upload everything EXCEPT `admin.html`, `scripts/admin.js` and the copy script.

## Format
- 4 groups, each a 1v1 bracket, stopping at the top 24 (96 girls).
- Wildcard: you pick 12 eliminated girls per group (48). One round, 24 win.
- Tournament: 120 girls. 8 byes, then 64, 32, 16, quarters, semis, third place, Grand Final.
- Public votes decide every match. The old judges' score is gone.

## Don't change once voting starts
Group membership and `BRACKET_SEEDS`. Either one redraws the bracket.
