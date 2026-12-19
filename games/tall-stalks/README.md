# Tall Stalks

A push-your-luck card game for one: flip cards to grow three stalks of rising cards, harvest them before a low card
snaps one.

- Play: `npm run dev`, then http://localhost:8787/play/tall-stalks
- Shows: `kit.cards` (the deck, `cards.draw` for faces, backs and empty places), `kit.shuffle`, `kit.tween` (the card
  turning over, sliding to its stalk and dropping after a snap), `kit.ui` (the plot menu, once a second plot is open),
  `kit.fx`, `kit.sfx`, `kit.music` (three moods: calm, a streak of three with drums, the last cards) and saved progress
  (`state.save` keeps the plots opened, the stars of each and the best streak, as numbers).
- The rules are the game's own: a stalk of n cards is worth n x n x 10, plus 25 for each pair of neighbours of one
  suit and 140 for a full stalk of six, times the streak (1 to 5). Stars are at the target, 1.4 and 1.8 times it.
- Pictures: `images/bg-dark.webp` and `images/bg-light.webp` (the painted garden, shelf and window box) and
  `images/back.webp` (the card back), pre-rendered from `artwork/tall-stalks/*.svg` with `npm run art -- tall-stalks`.
  Glows on top are live: the moon or sun, the shed window, a lamp on the shelf, fireflies, flowers ready to harvest,
  the streak, a harvest and a snap.
- The bot (`bot`, "Watch a demo") plays the first plot with the arrow keys as a careful player would: it counts the
  cards left (never their order), harvests threes until the streak is 3, then harvests when the snap risk passes
  30%, 25% or 20% for a stalk of 3, 4 or 5. It won the first plot on 1,000 of 1,000 seeds tried (3 stars on 970).
- Game, pictures and cover art: made for this repository, MIT.
