const spells = [
  {
    title: "Astral Ember", attribute: "Starfire", rank: "A",
    trait: "Piercing heat", color: "#ffd087", cover: "#502615", sigil: "star",
    incantation: ["Falling stars,", "lend me your fire."],
  },
  {
    title: "Lunar Veil", attribute: "Moonlight", rank: "A",
    trait: "Illusion ward", color: "#d8c3ff", cover: "#262039", sigil: "moon",
    incantation: ["Silver moon,", "open the hidden gate."],
  },
  {
    title: "Verdant Crown", attribute: "Wildwood", rank: "B",
    trait: "Restoring field", color: "#a6f0a1", cover: "#213325", sigil: "leaf",
    incantation: ["Roots below,", "shelter those above."],
  },
  {
    title: "Tempest Codex", attribute: "Storm", rank: "S",
    trait: "Chain lightning", color: "#9ee9ff", cover: "#182d49", sigil: "bolt",
    incantation: ["Sky of iron,", "answer with thunder."],
  },
  {
    title: "Glacier Archive", attribute: "Frost", rank: "B",
    trait: "Frozen barrier", color: "#bbf6ff", cover: "#243749", sigil: "crystal",
    incantation: ["Winter,", "seal this place in glass."],
  },
  {
    title: "Obsidian Oath", attribute: "Shadow", rank: "S",
    trait: "Binding field", color: "#ffa5dc", cover: "#361527", sigil: "diamond",
    incantation: ["Silent shadow,", "bind what I mark."],
  },
];

const fingers = [
  [5, 6, 8],
  [9, 10, 12],
  [13, 14, 16],
  [17, 18, 20],
];

const deck = [];
const OPEN_HOLD_MS = 160;
const TRACKING_GRACE_MS = 220;

// hands swipes :)
const PAGE_COUNT = 3;
const SWIPE_WINDOW_MS = 420;
const FLIP_COOLDOWN_MS = 550;

function updatePageSwipe(book, x, y, width, height, now) {
  const start = book.swipeStart;

  if (now - start.time > SWIPE_WINDOW_MS) {
    book.swipeStart = { x, y, time: now };
    return;
  }

  if (now - book.flippedAt < FLIP_COOLDOWN_MS) return;

  const dx = x - start.x;
  const dy = y - start.y;

  if (Math.abs(dx) < width * 0.17 || Math.abs(dy) > height * 0.10) return;

  book.swipeStart = { x, y, time: now };

  const direction = dx > 0 ? 1 : -1;
  const nextPage = Math.max(0, Math.min(PAGE_COUNT - 1, book.page + direction));

  if (nextPage === book.page) return;

  book.previousPage = book.page;
  book.page = nextPage;
  book.flippedAt = now;
}
function drawSpell() {
  if (deck.length === 0) deck.push(...spells);
  return deck.splice(Math.floor(Math.random() * deck.length), 1)[0];
}

function countExtendedFingers(hand, width, height) {
  function distance(a, b) {
    return Math.hypot(
      (hand[a].x - hand[b].x) * width,
      (hand[a].y - hand[b].y) * height
    );
  }

  const palmLength = distance(0, 9);
  if (palmLength < 5) return 0;

  return fingers.filter(([base, joint, tip]) =>
    distance(0, tip) > distance(0, joint) + palmLength * 0.04 &&
    distance(base, tip) > distance(base, joint) * 1.2
  ).length;
}

export class GrimoireGestures {
  hands = new Map();
  openHands = 0;

  update(hands, labels, width, height, now) {
    this.openHands = 0;

    // Clear stale positions before assigning this frame's detections.
    for (const state of this.hands.values()) {
      if (now - state.lastSeen > TRACKING_GRACE_MS) {
        state.openSince = null;
        state.book = null;
      }
    }

    hands.forEach((hand, index) => {
      const label = labels[index];
      const uniqueLabel = label && labels.indexOf(label) === labels.lastIndexOf(label);
      const key = uniqueLabel ? label : index;

      let state = this.hands.get(key);
      if (!state) {
        state = {
          openSince: null,
          lastSeen: now,
          lastOpen: -Infinity,
          spell: null,
          book: null,
        };
        this.hands.set(key, state);
      }

      state.lastSeen = now;
      const open = countExtendedFingers(hand, width, height) >= 3;

      if (open) {
        this.openHands += 1;
        state.lastOpen = now;
        state.openSince ??= now;
      } else if (now - state.lastOpen > TRACKING_GRACE_MS) {
        state.openSince = null;
        state.book = null;
        return;
      }

      const x = (hand[0].x + hand[5].x + hand[17].x) * width / 3;
      const y = (hand[0].y + hand[5].y + hand[17].y) * height / 3;

      if (open && !state.book && now - state.openSince >= OPEN_HOLD_MS) {
        state.spell ??= drawSpell();
        state.book = {
          spell: state.spell,
          openedAt: now,
          x,
          y,
          page: 0,
          previousPage: 0,
          flippedAt: -Infinity,
          swipeStart: { x, y, time: now },
        };
      }

      if (state.book) {
        state.book.x += (x - state.book.x) * 0.68;
        state.book.y += (y - state.book.y) * 0.68;
        if (state.book) {
          state.book.x += (x - state.book.x) * 0.68;
          state.book.y += (y - state.book.y) * 0.68;
          if (open) updatePageSwipe(state.book, x, y, width, height, now);
        }
      }
    });

    return Array.from(this.hands.values()).flatMap(
      state => state.book ? [state.book] : []
    );
  }
}