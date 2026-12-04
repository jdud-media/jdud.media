/*
  JDUD.MEDIA PRICE LIST
  ---------------------------------------------------------------
  This is the only file you need to edit when your prices change.
  Change a number, save, commit, and push to GitHub. The plan
  builder on your site updates itself.

  Rates come from the Jdud.Media pricing tracker (16-20 basketball
  jobs a month, no lens rental, 30 min of photo editing).
  Keep every per-game rate at or above your tracker minimum.
*/
window.JDUD_PRICES = {
  business: {
    name: "Jdud.Media",
    owner: "Josiah",
    email: "jdud.media@gmail.com",
    homeBase: "Forney",
    instagram: "@jdud.media"
  },

  // Sales tax estimate shown on every plan (Texas 6.25% + local up to 2%).
  salesTaxRate: 0.0825,

  // Deposit to hold dates.
  depositRate: 0.5,

  // How long a plan's prices are held, in days.
  priceHoldDays: 14,

  travel: {
    freeMiles: 30,        // one-way miles from Forney with no travel fee
    perMile: 0.8,         // per extra mile, counted both ways
  },

  // Per-game rates. "tiers" are based on how many games are booked.
  coverage: {
    photos: {
      label: "Game photos",
      short: "Photos",
      blurb: "Full-game coverage from warmups to the final buzzer, edited and delivered in an online gallery within 24 hours.",
      includes: [
        "Warmups, action, bench and postgame moments",
        "Edited gallery delivered within 24 hours",
        "High-res downloads ready to post or print"
      ],
      // single-game prices by who it's for
      single: { team: 295, athlete: 275, teamFirstTime: 275 },
      // 4 or more games
      season: { minGames: 4, rate: 265 }
    },
    combo: {
      label: "Photos + short recap",
      short: "Photos + recap",
      blurb: "The full photo gallery plus a 20-30 second vertical recap made for Instagram and TikTok.",
      includes: [
        "Everything in game photos",
        "20-30 second vertical recap, posted-ready within 24 hours",
        "Licensed music and clean, natural color"
      ],
      recapAddOn: 140,      // added to the photo rate for 1-3 games
      tiers: [
        { minGames: 4, rate: 405 },
        { minGames: 6, rate: 380 },
        { minGames: 10, rate: 365 }
      ]
    },
    recap: {
      label: "Short recap only",
      short: "Short recap",
      blurb: "A 20-30 second vertical recap of the game, built for social media.",
      includes: [
        "20-30 second vertical recap",
        "Delivered within 24 hours",
        "Licensed music"
      ],
      tiers: [
        { minGames: 1, rate: 250 },
        { minGames: 6, rate: 240 },
        { minGames: 10, rate: 225 }
      ]
    },
    cinematic: {
      label: "Cinematic game film",
      short: "Cinematic film",
      blurb: "A 60-90 second cinematic film of the game, color graded and cut to licensed music.",
      includes: [
        "60-90 second cinematic film",
        "Vertical and horizontal versions",
        "10-15 second teaser the day after",
        "Final film delivered within 48 hours"
      ],
      tiers: [
        { minGames: 1, rate: 350 },
        { minGames: 6, rate: 330 },
        { minGames: 10, rate: 315 }
      ]
    },
    workout: {
      label: "Workout or training session",
      short: "Workout session",
      blurb: "Photos from a training session, skills workout or open gym.",
      includes: [
        "Up to about 2 hours on site",
        "Edited gallery within 24 hours"
      ],
      rate: 220
    }
  },

  // Free bonuses that unlock at 10+ games.
  bonuses: {
    cinematicSeason: { minGames: 10, label: "End-of-season hype video", value: 400 },
    recapSeason: { minGames: 10, label: "One cinematic upgrade for a big game of your choice", value: 90 }
  },

  addOns: [
    { id: "seniorNight", label: "Senior Night spotlight", price: 150, unit: "each",
      note: "Extra photos of each senior and their family on Senior Night." },
    { id: "playerReel", label: "Player highlight reel", price: 150, unit: "each",
      note: "A highlight reel built around one player. Good for recruiting." },
    { id: "hypeVideo", label: "End-of-season hype video", price: 400, unit: "once",
      note: "A season-long film for the banquet or social media." },
    { id: "extraGame", label: "Extra game, same day and gym", price: 165, unit: "each",
      note: "Photos from JV or another game in the same gym that day." },
    { id: "extraHour", label: "Extra time on site", price: 50, unit: "hour",
      note: "For media days, team photos or anything past the game." }
  ],

  // Sports. Set enabled:true to turn a sport back on.
  sports: [
    { id: "basketball", label: "Basketball", enabled: true },
    { id: "football", label: "Football", enabled: false, offNote: "Back next season" },
    { id: "other", label: "Other sport or event", enabled: true }
  ]
};
