/* =========================================================
   MEGA MESSY TOURNAMENT - SEASON DATA
   Everything that changes during the season.
   You don't need to edit this by hand: admin.html writes it.

   GROUP_ASSIGNMENTS  OPTIONAL overrides: "girlID": [group 1-4, number in group]
                      (every girl already has her group + number in
                      girls-data.js; leave this {} unless you move girls)
   WILDCARD_PICKS     12 girl IDs per group
   RESULTS            "roundKey": winner IDs in match order
   VOTING_OPEN        round keys visitors can vote in now
========================================================= */

const GROUP_ASSIGNMENTS = {};

const WILDCARD_PICKS = { "1": [], "2": [], "3": [], "4": [] };

const RESULTS = {};

const VOTING_OPEN = [];
