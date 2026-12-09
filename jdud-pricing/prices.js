/*
  JDUD.MEDIA PRICE LIST
  ---------------------------------------------------------------
  This is the only file you need to edit when your prices change.
  Change a number, save, commit, and push to GitHub. The plan
  builder on your site updates itself.


  Rates follow the Dec 8, 2026 fix spec (checked against DFW competitors).
  Every per-game product uses the same ladder: 1-3 / 4-5 / 6-9 / 10+ games.
*/
window.JDUD_PRICES = {
  business: {
    name: "Jdud.Media",
    owner: "Josiah",
    email: "jdud.media@gmail.com",
    homeBase: "Forney",
    instagram: "@jdud.media"
  },

  // Deposit to hold dates.
  depositRate: 0.5,

  // How long a plan's prices are held, in days.
  priceHoldDays: 14,

  // Booking terms shown on the plan summary and the final plan.
  policies: {
    deposit: "A 50% deposit holds your dates and is non-refundable once paid. The balance is due 7 days before the first game.",
    confirm: "I personally confirm your final price and date within 24 hours of your request.",
    revisions: "Two rounds of minor edits (color, crop, selects) are included within 14 days of delivery. Major changes are billed separately.",
    travel: "Flights, hotels and meals are billed at the rates shown, and receipts are available on request.",
    cancellation: "Cancel more than 14 days before the first date and your deposit is refunded minus a $50 processing fee. Within 14 days, the deposit is non-refundable."
  },

  // Shown under the calculator and in the plan summary.
  coversText: "You are not just paying for the hours at the game. Your price covers my time shooting and editing, travel and gas to get to your gym, professional camera gear and the wear and tear on it, and editing software. I also pay income and self-employment taxes on what I earn, so my prices account for that. That is how I can deliver a full edited gallery in 24 hours and be there for every level, every game.",

  travel: {
    freeMiles: 30,        // one-way miles from Forney with no travel fee
    perMile: 0.8,         // per extra mile, counted both ways, charged per trip
  },

  // Out-of-town costs, added on top of the coverage price when we travel.
  outOfTown: {
    flight: { label: "Round-trip flight", price: 350 },
    hotel: { label: "Hotel", price: 150, unit: "night" },
    meals: { label: "Meals", price: 75, unit: "day" }
  },

  // Per-game ladder used by every per-game product.
  ladder: {
    breaks: [1, 4, 6, 10],
    labels: ["1-3 games", "4-5 games", "6-9 games", "10+ games"]
  },

  // Coverage options. "rates" are per game for [1-3, 4-5, 6-9, 10+].
  coverage: {
    photos: {
      label: "Game photos",
      short: "Photos",
      blurb: "Full-game coverage from warmups to the final buzzer, with a full edited gallery online. Typically 100+ edited photos per game. Delivered in 24 hours.",
      rates: [275, 260, 250, 240]
    },
    combo: {
      label: "Photos + short recap",
      short: "Photos + recap",
      blurb: "Everything in Game photos, plus a 20-30 second vertical recap for Instagram and TikTok. Photos in 24 hours, recap in 32 hours.",
      rates: [415, 395, 375, 355]
    },
    recap: {
      label: "Short recap only",
      short: "Short recap",
      blurb: "A 20-30 second vertical recap for Instagram and TikTok. Delivered in 32 hours.",
      rates: [250, 250, 235, 220]
    },
    cinematic: {
      label: "Cinematic game film",
      short: "Cinematic film",
      blurb: "A 60-90 second film, color graded and cut to licensed music. Delivered in 48 to 72 hours.",
      rates: [350, 350, 330, 310]
    },
    mediaday: {
      label: "Media Day",
      short: "Media Day",
      blurb: "Posed team photos, individual headshots and action shots on site. Full edited gallery delivered in 48 hours.",
      team: 750,           // per team media day
      individual: 295,     // per individual media day
      perPlayer: { price: 45, minimum: 450, note: "Team pricing is the default. Per-player pricing is available for smaller groups." }
    },
    workout: {
      label: "Workout or training session",
      short: "Workout session",
      blurb: "Photos from a training session, skills workout or open gym. Up to about 2 hours on site. Delivered in 24 hours.",
      rate: 220            // flat per session
    },
    focused: {
      label: "Focused athlete coverage",
      short: "Focused athletes",
      blurb: "Photos focused on the athletes you book, not a full team gallery. Edited gallery delivered in 24 hours.",
      perAthlete: 75,      // per athlete per game
      minAthletes: 4
    }
  },

  // Big Game Mix: upgrade some recap games to cinematic, for +upcharge each.
  bigGameMix: { upcharge: 90, minGames: 2, coverage: "recap" },

  // Free bonuses that unlock at 10+ games.
  bonuses: {
    cinematicSeason: { minGames: 10, label: "End-of-season hype video", value: 550 },
    recapSeason: { minGames: 10, label: "One cinematic upgrade for a big game of your choice", value: 90 }
  },

  // Wording for "Extra game" changes with the coverage the family chose.
  extraGameWhat: {
    photos: "photos",
    combo: "photos and a recap",
    recap: "a recap",
    cinematic: "a cinematic film",
    workout: "photos",
    mediaday: "photos",
    focused: "photos"
  },

  addOns: [
    { id: "seniorNight", label: "Senior Night spotlight", price: 150, unit: "each",
      blurb: "A portrait session with each senior and extra photos of their family on Senior Night. Priced per senior." },
    { id: "playerReel", label: "Player highlight reel", price: 185, unit: "each",
      blurb: "A full highlight video built from game footage, good for recruiting. Delivered in 48 to 72 hours." },
    { id: "hypeVideo", label: "End-of-season hype video", price: 550, unit: "once",
      blurb: "A 60-90 second season recap film, filmed at games and practices throughout the season, for the banquet or social media." },
    { id: "extraGame", label: "Extra game, same day and gym", price: 165, unit: "each",
      blurb: "Coverage of a JV, freshman or extra game at the same venue that day: {what}." },
    { id: "extraHour", label: "Extra time on site", price: 85, unit: "hour",
      blurb: "For media days, team photos, or anything past the game." }
  ],

  // Sports. Set enabled:true to turn a sport on. "other" asks the family to name it.
  sports: [
    { id: "basketball", label: "Basketball", enabled: true },
    { id: "football", label: "Football", enabled: true },
    { id: "volleyball", label: "Volleyball", enabled: true },
    { id: "soccer", label: "Soccer", enabled: true },
    { id: "lacrosse", label: "Lacrosse", enabled: true },
    { id: "golf", label: "Golf", enabled: true },
    { id: "dance", label: "Dance", enabled: true },
    { id: "cheer", label: "Cheer", enabled: true },
    { id: "other", label: "Other sport or event", enabled: true }
  ]
};
