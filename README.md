# MEGA Messy Tournament: full site

    index.html                  home
    maintenance.html            "back soon" page (switch: scripts/maintenance.js)
    admin.html                  PRIVATE, don't upload
    girls/all.html              all contestants, filters, 20 per page
    girls/profiles/profile.html profile, ratings, YouTube video
    girls/qualified.html, wildcard.html, eliminated.html
    qualifying/groups/          4 group brackets
    tournament/                 wildcard and knockout stages
    assets/images/girls/1-4/    <number> - <Name>/A.png B.png C.png T.png

## Setup
1. Keep a backup of your old site.
2. Open admin.html, put girls into groups, download season-data.js into scripts/.
3. Admin > Images: download copy-images.ps1, put it next to index.html and run
   `powershell -ExecutionPolicy Bypass -File copy-images.ps1`
   It makes every girl's folder and copies any old images it finds.
4. Run supabase-setup.sql in Supabase (see SUPABASE-GUIDE.md).
5. To start voting: set VOTING_ENABLED = true in scripts/votes.js and open rounds in admin.
6. Upload everything except admin.html, scripts/admin.js and the .ps1 file.

## Keep your own files
- assets/favicon/ and assets/icons/rating/ are not in this zip. Copy yours in.
- assets/images/fallback/ holds plain placeholders. Use your own if you have them.
