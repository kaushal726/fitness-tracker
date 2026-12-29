/* What each release brought, for the "What's new" pop-up and the list in Profile. Newest first.
 *
 * Every release that is deployed adds an entry here and raises "version" in package.json to match; a test fails if
 * the two disagree, so an update cannot go out without its note. Write for the person using the app: what they can do
 * now, in plain words, not what changed in the code.
 */
export type ChangeKind = "new" | "better" | "fix";

export interface ReleaseChange {
  kind: ChangeKind;
  title: string;
  text: string;
}

export interface Release {
  /** The same as "version" in package.json when this is the newest release. */
  version: string;
  /** As shown: "22 Nov 2026", or the month when the day is not known. */
  date: string;
  title: string;
  changes: ReleaseChange[];
}

export const CHANGE_LABELS: Record<ChangeKind, string> = { new: "New", better: "Better", fix: "Fixed" };

export const RELEASES: Release[] = [
  {
    version: "1.4.5",
    date: "29 Dec 2026",
    title: "Carbs and fat, day by day",
    changes: [
      {
        kind: "new",
        title: "Daily chart for protein, carbs and fat",
        text: "On Body, switch between the three to see your average against your goal and each of the last 14 days. Tap a day to read it.",
      },
    ],
  },
  {
    version: "1.4.4",
    date: "29 Dec 2026",
    title: "Swipe on Today",
    changes: [
      {
        kind: "new",
        title: "Swipe between days",
        text: "Slide the calories card to the right for the day before, and to the left to come back.",
      },
      {
        kind: "new",
        title: "Swipe between meals",
        text: "Slide the meals card to move between breakfast, lunch, snack and dinner.",
      },
    ],
  },
  {
    version: "1.4.3",
    date: "28 Dec 2026",
    title: "More namkeen and snacks",
    changes: [
      {
        kind: "new",
        title: "Diet and lite chivda",
        text: "Diet chuda and lite chivda from Haldiram's, Bikaji, Bikano, Chheda's, Laxminarayan and more, plus a roasted homemade one.",
      },
      {
        kind: "new",
        title: "140 more foods",
        text: "Namkeen, sweets, frozen snacks, naan and ready meals from Haldiram's, Bikaji and Bikano, with snacks from Balaji, Prabhuji, Jabsons, Too Yumm, Crax and others.",
      },
      {
        kind: "better",
        title: "Search",
        text: "Chivda, chiwda and chevdo now find the same foods.",
      },
    ],
  },
  {
    version: "1.4.2",
    date: "23 Dec 2026",
    title: "A clearer week by week",
    changes: [
      {
        kind: "better",
        title: "Week by week",
        text: "On the Body tab, bars now go down for weight lost and up for weight gained, with the amount on each week. See your total, your best week and your plan at a glance, and tap a week for its details.",
      },
    ],
  },
  {
    version: "1.4.1",
    date: "23 Dec 2026",
    title: "Your foods, one by one",
    changes: [
      {
        kind: "better",
        title: "Add each food on its own",
        text: "Add food now lists everything from your last meal separately, each with its own plus button, so you add only what you had. This takes the place of Have it again.",
      },
    ],
  },
  {
    version: "1.4.0",
    date: "23 Dec 2026",
    title: "Suggestions that know your food",
    changes: [
      {
        kind: "new",
        title: "Have it again",
        text: "Add food now starts with the meals you have had before. One tap adds the whole meal, in the amounts you had.",
      },
      {
        kind: "new",
        title: "Goes with your meal",
        text: "Add a roti and see what completes it, starting with what you usually have with it. It updates with every food you add.",
      },
      {
        kind: "better",
        title: "The right foods for each meal",
        text: "Breakfast, lunch, snack and dinner each have their own suggestions now, with your own foods first. No more tea at lunch, dal at breakfast or raw vegetables as healthy picks.",
      },
      {
        kind: "better",
        title: "Real amounts",
        text: "Suggestions add what people really take, like 3 idlis or 2 rotis, until you choose your own.",
      },
      {
        kind: "better",
        title: "Bottom bar",
        text: "A little taller and easier to tap.",
      },
    ],
  },
  {
    version: "1.3.0",
    date: "23 Dec 2026",
    title: "A new, softer look",
    changes: [
      {
        kind: "new",
        title: "Your calories on a body that fills up",
        text: "The card on Today shows what is left in big figures, and a body beside it fills from the feet up as you eat. It starts very thin, fills out with every tenth of your goal you eat, and grows heavier if you go over.",
      },
      {
        kind: "new",
        title: "One meal at a time",
        text: "Tap Breakfast, Lunch, Snack or Dinner on Today to see what is in it and add to it.",
      },
      {
        kind: "better",
        title: "Protein, carbs, fat and fiber fill as you go",
        text: "Each one has its own tile that fills up towards your goal, with a tick once you are there.",
      },
      {
        kind: "better",
        title: "A new bar at the bottom",
        text: "Today, History, Insights and Body sit around one Add button. Open your profile from the button at the top of the screen.",
      },
      {
        kind: "better",
        title: "Screens and meals slide in",
        text: "Changing tabs or meals now slides the next one in from its side.",
      },
      {
        kind: "better",
        title: "Every screen redrawn",
        text: "Softer cards and rounder buttons, in light and dark and in every accent colour.",
      },
    ],
  },
  {
    version: "1.2.12",
    date: "23 Dec 2026",
    title: "Oats and milk in one tap",
    changes: [
      {
        kind: "new",
        title: "Pintola chocolate oats with toned milk",
        text: "One bowl holds 50 g of oats and 200 ml of toned milk, so both are logged together. Search for Pintola oats with milk.",
      },
    ],
  },
  {
    version: "1.2.11",
    date: "17 Dec 2026",
    title: "Chicken Patpora",
    changes: [
      {
        kind: "new",
        title: "Log Jharkhand’s leaf-roasted chicken",
        text: "Search for Chicken Patpora or Patpora Chicken and log it by plate, katori or gram. Nutrition estimates exclude bones and the leaf wrapping.",
      },
    ],
  },
  {
    version: "1.2.10",
    date: "17 Dec 2026",
    title: "Weight history for screen readers",
    changes: [
      {
        kind: "fix",
        title: "Two weights on the first day",
        text: "If your profile has no weigh-in date, the weight chart’s screen reader table now keeps your starting weight and your first day’s estimate in separate rows as the chart updates.",
      },
    ],
  },
  {
    version: "1.2.9",
    date: "17 Dec 2026",
    title: "Share EatRight with friends",
    changes: [
      {
        kind: "new",
        title: "Share the app from Settings",
        text: "Tap Share app to send a friend a link to EatRight. If your device can’t open a share menu, you can copy the link instead. Your logs and progress stay private.",
      },
      {
        kind: "fix",
        title: "Water toggle in Settings",
        text: "The Show water on Today switch now lines up with the other settings, and its description wraps on small screens.",
      },
    ],
  },
  {
    version: "1.2.8",
    date: "15 Dec 2026",
    title: "Faster, more forgiving search",
    changes: [
      {
        kind: "better",
        title: "Search copes with typing mistakes",
        text: "Swapped or missing letters, like sabmar idli or jera rusk, now find the right food much more often, and the closest spelling is picked first.",
      },
      {
        kind: "better",
        title: "Results while you are still typing",
        text: "Typing half a word, like corn sandwi, now puts the food that starts with it at the top instead of foods that only share a word.",
      },
      {
        kind: "better",
        title: "Search is about twice as fast",
        text: "Results come up sooner as you type, which helps most on older phones.",
      },
    ],
  },
  {
    version: "1.2.7",
    date: "15 Dec 2026",
    title: "Smarter search and more soya dishes",
    changes: [
      {
        kind: "fix",
        title: "Chilli searches no longer list black pepper dishes",
        text: "Searching for chilli chicken, chilli paneer or soya chilli used to bring up Kali Mirch dishes, which are made with black pepper. They now stay apart.",
      },
      {
        kind: "better",
        title: "Search understands plurals",
        text: "Typing chapatis, veg momo or cashew now finds the same foods as chapati, veg momos or cashews, with the plain food first.",
      },
      {
        kind: "new",
        title: "Soya chaap starters and soyabean chilli",
        text: "Chilli, manchurian, 65, schezwan, honey chilli, crispy, hot garlic, black pepper and lollipop soya chaap, dry or in gravy. Soyabean chilli and soya nuggets chilli now find the chilli soya chunks. Values are estimates, so check the label when it matters.",
      },
    ],
  },
  {
    version: "1.2.6",
    date: "8 Dec 2026",
    title: "Rotis made from dal",
    changes: [
      {
        kind: "new",
        title: "Urad, moong, chana, masoor, toor and mixed dal rotis",
        text: "Search now finds rotis made from dal itself, including the white urad dal that is used for idli. Values are estimates, so check the label when it matters.",
      },
    ],
  },
  {
    version: "1.2.5",
    date: "8 Dec 2026",
    title: "Water is optional on Today, and momos without maida",
    changes: [
      {
        kind: "new",
        title: "Show water on Today, if you want it",
        text: "The water card is now off on the Today screen. Turn on \"Show water on Today\" in Profile to bring it back. You can still log water from Profile any time.",
      },
      {
        kind: "new",
        title: "Momos made without maida",
        text: "Search now finds whole wheat, ragi, besan, oats, cabbage-wrap, lettuce-cup and rice-paper momos. Values are estimates, so check the label when it matters.",
      },
    ],
  },
  {
    version: "1.2.4",
    date: "2 Dec 2026",
    title: "More fast food and drink choices",
    changes: [
      {
        kind: "new",
        title: "Burgers, pizzas and sides from popular chains",
        text: "Search now finds more items from the big burger and pizza chains, including burgers, wings, sides and drinks. Values are estimates, so check the label when it matters.",
      },
      {
        kind: "new",
        title: "More spirits and brandies",
        text: "Several more whisky, rum, brandy and vodka brands are now in the search, each with a 30 ml peg.",
      },
    ],
  },
  {
    version: "1.2.3",
    date: "1 Dec 2026",
    title: "More Rajasthani, Banarasi and street foods",
    changes: [
      {
        kind: "new",
        title: "Rajasthani and Banarasi dishes",
        text: "Pyaaz kachori, methi gatta, panchkoota, ghevar, laapsi and Banarasi kachori sabzi and chaat are now in the search.",
      },
      {
        kind: "new",
        title: "Street and tea-stall drinks",
        text: "Nimbu pani (lemon soda) and kulhad chai now show up as their own items.",
      },
    ],
  },
  {
    version: "1.2.2",
    date: "30 Nov 2026",
    title: "More wheat rolls, and more ways to have wings, popcorn chicken and bonda",
    changes: [
      {
        kind: "new",
        title: "Chicken and other wheat rolls",
        text: "Rolls made with wheat roti now come in chicken, paneer, egg, potato and soya versions, including home style and less oil ones.",
      },
      {
        kind: "new",
        title: "More snack styles",
        text: "Popcorn chicken, fried chicken wings and bonda now also come in home style, desi masala and less oil versions.",
      },
    ],
  },
  {
    version: "1.2.1",
    date: "29 Nov 2026",
    title: "A better desktop view, and more chicken dishes",
    changes: [
      {
        kind: "better",
        title: "Today on a big screen",
        text: "On a laptop or desktop, calories, macros and water now sit together on the left and your meals fill the right, so the whole day is in view without scrolling.",
      },
      {
        kind: "new",
        title: "Dry and bhuna-style chicken",
        text: "Nearly 200 more chicken dishes: dry curries, bhuna, sukha and fry styles from every region, in boneless, bone-in and desi versions, plus plates with roti, rice or naan.",
      },
    ],
  },
  {
    version: "1.2.0",
    date: "27 Nov 2026",
    title: "Back up your data, and a water goal that fits you",
    changes: [
      {
        kind: "new",
        title: "Sign in with Google (optional)",
        text: "Sign in and your food, water and weight are saved to your own account, so a new or lost phone loses nothing. Prefer not to? Choose Continue without an account and the app works as before.",
      },
      {
        kind: "new",
        title: "Water goal from your weight",
        text: "Your daily water goal is now worked out from your body weight and how active you are, and changes when they do. You can still set your own.",
      },
    ],
  },
  {
    version: "1.1.1",
    date: "24 Nov 2026",
    title: "A clearer calorie plan",
    changes: [
      {
        kind: "fix",
        title: "Timeline matches your plan",
        text: "When you change how long you give yourself, the pace shown now uses how active you really are, so it agrees with your daily calories.",
      },
      {
        kind: "better",
        title: "Why the calories did not change",
        text: "A timeline faster than is safe keeps your calories at the safe pace. The note now says so, instead of looking as if your change was ignored.",
      },
    ],
  },
  {
    version: "1.1.0",
    date: "22 Nov 2026",
    title: "Over a thousand new foods, and better search",
    changes: [
      {
        kind: "new",
        title: "More than 1,100 new foods",
        text: "Kachori, bara and pakoda types, many kinds of chocolate and chocolate sweets, street food and local dishes from every region, market and packaged foods. The app now knows over 18,500 foods.",
      },
      {
        kind: "better",
        title: "Search puts the plain food first",
        text: "A search shows the everyday food before a brand's product, so you get what you meant. Type the brand to find its products.",
      },
      {
        kind: "better",
        title: "Other spellings found too",
        text: "Over 240 foods now also answer to the other ways people spell them.",
      },
      {
        kind: "new",
        title: "What's new",
        text: "Every update now comes with a short note like this one. You can read them again any time in Profile.",
      },
    ],
  },
  {
    version: "1.0.0",
    date: "Nov 2026",
    title: "Sweets, reminders and a new look",
    changes: [
      {
        kind: "new",
        title: "Indian sweets and festival prasad",
        text: "Chhath prasad and thekua, panjiri, flavoured peda, barfi and ladoo, and many regional sweets.",
      },
      {
        kind: "better",
        title: "Meal cards show what you ate",
        text: "Breakfast, lunch, snack and dinner show only the calories eaten, with no target to reach.",
      },
      {
        kind: "new",
        title: "A new logo",
        text: "A leaf-and-flame logo for the app and its notifications.",
      },
      {
        kind: "new",
        title: "Reminders",
        text: "Gentle nudges to log your meals and drink water, and a weigh-in on Saturdays.",
      },
    ],
  },
];

export const latestRelease = (): Release => RELEASES[0];
