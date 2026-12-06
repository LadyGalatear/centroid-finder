const spells = [
  {
    title: "Astral Ember",
    attribute: "Starfire",
    rank: "A",
    trait: "Piercing heat",
    color: "#ffd087",
    cover: "#502615",
    sigil: "star",
    incantation: ["Falling stars,", "lend me your fire."],
  },
  {
    title: "Lunar Veil",
    attribute: "Moonlight",
    rank: "A",
    trait: "Illusion ward",
    color: "#d8c3ff",
    cover: "#262039",
    sigil: "moon",
    incantation: ["Silver moon,", "open the hidden gate."],
  },
  {
    title: "Verdant Crown",
    attribute: "Wildwood",
    rank: "B",
    trait: "Restoring field",
    color: "#a6f0a1",
    cover: "#213325",
    sigil: "leaf",
    incantation: ["Roots below,", "shelter those above."],
  },
  {
    title: "Tempest Codex",
    attribute: "Storm",
    rank: "S",
    trait: "Chain lightning",
    color: "#9ee9ff",
    cover: "#182d49",
    sigil: "bolt",
    incantation: ["Sky of iron,", "answer with thunder."],
  },
  {
    title: "Glacier Archive",
    attribute: "Frost",
    rank: "B",
    trait: "Frozen barrier",
    color: "#bbf6ff",
    cover: "#243749",
    sigil: "crystal",
    incantation: ["Winter,", "seal this place in glass."],
  },
  {
    title: "Obsidian Oath",
    attribute: "Shadow",
    rank: "S",
    trait: "Binding field",
    color: "#ffa5dc",
    cover: "#361527",
    sigil: "diamond",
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
const SWIPE_WINDOW_MS = 950;
const FLIP_COOLDOWN_MS = 550;

function updatePageSwipe(book, x, y, width, height, now) {
  if (book.swipeAnchor !== book.swipeStart) {
    book.swipeAnchor = book.swipeStart;
    book.swipeSamples = [book.swipeStart];
  }

  if (now - book.flippedAt < FLIP_COOLDOWN_MS) {
    book.swipeSamples = [];
    return;
  }

  const samples = book.swipeSamples.filter(
    (point) => now - point.time <= SWIPE_WINDOW_MS
  );

  const start = samples.find(
    (point) =>
      Math.abs(x - point.x) >= width * 0.08 &&
      Math.abs(y - point.y) <= height * 0.16
  );

  samples.push({ x, y, time: now });
  book.swipeSamples = samples;

  if (!start) return;

  book.swipeSamples = [];
  const direction = x > start.x ? 1 : -1;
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

  return fingers.filter(
    ([base, joint, tip]) =>
      distance(0, tip) > distance(0, joint) + palmLength * 0.04 &&
      distance(base, tip) > distance(base, joint) * 1.2
  ).length;
}

export class GrimoireGestures {
  hands = new Map();
  openHands = 0;
  holderKey = null;
  swipeHandKey = null;

  update(hands, labels, width, height, now) {
    this.openHands = 0;
    const visibleHands = new Map();

    hands.forEach((hand, index) => {
      const label = labels[index];
      const uniqueLabel =
        label && labels.indexOf(label) === labels.lastIndexOf(label);
      const key = uniqueLabel ? label : index;
      const x = ((hand[0].x + hand[5].x + hand[17].x) * width) / 3;
      const y = ((hand[0].y + hand[5].y + hand[17].y) * height) / 3;
      const open = countExtendedFingers(hand, width, height) >= 3;

      visibleHands.set(key, { x, y });

      let state = this.hands.get(key);
      if (!state) {
        state = {
          openSince: null,
          lastOpen: -Infinity,
          spell: null,
          book: null,
        };
        this.hands.set(key, state);
      }

      if (!open) {
        state.openSince = null;
        return;
      }

      this.openHands += 1;
      state.openSince ??= now;
      state.lastOpen = now;
    });

    for (const [key, state] of this.hands) {
      if (!visibleHands.has(key)) state.openSince = null;
    }

    // Keep the first hand as the holder until it closes or leaves view.
    if (this.holderKey !== null) {
      const holder = this.hands.get(this.holderKey);

      if (now - holder.lastOpen > TRACKING_GRACE_MS) {
        holder.book = null;
        this.holderKey = null;
        this.swipeHandKey = null;
      }
    }

    if (this.holderKey === null) {
      for (const [key, position] of visibleHands) {
        const state = this.hands.get(key);
        if (state.openSince === null || now - state.openSince < OPEN_HOLD_MS) {
          continue;
        }

        state.spell ??= drawSpell();
        state.book = {
          spell: state.spell,
          openedAt: now,
          x: position.x,
          y: position.y,
          page: 0,
          previousPage: 0,
          flippedAt: -Infinity,
          swipeStart: null,
        };

        this.holderKey = key;
        break;
      }
    }

    if (this.holderKey === null) return [];

    const book = this.hands.get(this.holderKey).book;
    const holderPosition = visibleHands.get(this.holderKey);

    const holderState = this.hands.get(this.holderKey);

    if (
      holderPosition &&
      holderState.openSince !== null &&
      now - holderState.openSince >= 450 &&
      !book.palmSpellCast
    ) {
      book.palmSpellCast = true;
      book.castAt = now;
    }

    if (holderPosition) {
      book.x += (holderPosition.x - book.x) * 0.68;
      book.y += (holderPosition.y - book.y) * 0.68;
    }

    // Only the other hand can turn pages.
    const swipeHand = holderPosition
      ? Array.from(visibleHands.entries()).find(
          ([key]) => key !== this.holderKey
        )
      : undefined;

    if (!swipeHand) {
      this.swipeHandKey = null;
      book.swipeStart = null;
      book.swipePosition = null;
      book.isPinching = false;
      return [book];
    }

    const [key, position] = swipeHand;
    const castingIndex = hands.findIndex((_, index) => {
      const label = labels[index];
      const uniqueLabel =
        label && labels.indexOf(label) === labels.lastIndexOf(label);
      return (uniqueLabel ? label : index) === key;
    });

    const castingHand = hands[castingIndex];

    if (castingHand) {
      const distance = (a, b) =>
        Math.hypot(
          (castingHand[a].x - castingHand[b].x) * width,
          (castingHand[a].y - castingHand[b].y) * height
        );

      const palmSize = Math.max(1, distance(0, 9));
      const gap = distance(4, 8) / palmSize;

      if (gap < 0.3 && !book.isPinching) {
        book.isPinching = true;
        book.castAt = now;
      }

      if (book.isPinching) {
        book.swipeStart = null;
        book.swipeSamples = [];

        if (gap > 0.48) book.isPinching = false;
        return [book];
      }
    }
    book.swipePosition = position;
    if (this.swipeHandKey !== key || !book.swipeStart) {
      this.swipeHandKey = key;
      book.swipeStart = { x: position.x, y: position.y, time: now };
    } else {
      updatePageSwipe(book, position.x, position.y, width, height, now);
    }

    return [book];
  }
}
