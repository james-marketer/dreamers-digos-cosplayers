// Paste your deployed Google Apps Script Web App URL here (see README.md).
// While this is empty the site runs in demo mode and nothing is saved.
window.DREAMERS_CONFIG = {
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbx_rmxQPiUuz7X-fYc6_o5XLl0Jgw9yUUhLA9cjpT49xC9p4Ug6s0XHryGbZVrOXdR0WQ/exec",
  // Optional: shown under the Partner / Volunteer buttons and used by them.
  FACEBOOK_URL: "https://www.facebook.com/yumesanctuarydigos",
  // Dreamers listed on the roster by hand. They always show first, before sheet-approved members.
  // Add one line per person: name, photo (put the file in the "featured" folder).
  // Optional extras: character, details, facebook, photos: ["a.jpg","b.jpg"]
  MEMBERS: [
    { name: "Neko Hime", photo: "featured/dreamer-6.jpg" },
    { name: "J.E.M.", photo: "featured/dreamer-9.jpg" }
  ],
  // Profile avatars for sheet members: which photo should come first.
  // A number = move that photo (1 = first, 2 = second...) to the front. A file path = show that picture first.
  AVATARS: {
    "Jett": 4,
    "Cheezy kei": 2,
    "Redfyrr": 3,
    "Salome Mayo": "featured/dreamer-10.jpg",
    "Yuichikaii": "featured/dreamer-11.jpg",
    "Rae/Luna": "featured/dreamer-12.jpg"
  },
  // Sponsor profiles for Dreamers (matched by name). Fields: personality (text), email, reach (text), link (https URL),
  // photos (list of files in "featured"), replacePhotos: true = use ONLY these photos, otherwise they are added after the sheet photos.
  PROFILES: {
    "brie elle": {
      personality: "Hello I'm Brie elle, a person that enjoys exploring different forms of art, fashion, and self-expression. I love taking photographs just as much as I enjoy being in front of the camera. I also have an interest in drawing, styling outfits, makeup, and putting together unique looks that reflect my personality.\n\nI enjoy bringing my favorite characters to life through makeup, and styling. My cosplay journey started in 2020, continued in 2025, and has recently become part of my life again in 2026.\n\nI love being creative, trying new things, and finding ways to recreate characters using what I already have. I may still be growing as a cosplayer but I am always excited to learn, improve, and meet people who share the same interests.",
      email: "Briellewinx888@gmail.com",
      link: "https://www.facebook.com/brielle.io",
      photos: ["featured/brie-1.jpg","featured/brie-2.jpg","featured/brie-3.jpg","featured/brie-4.jpg","featured/brie-5.jpg","featured/brie-6.jpg","featured/brie-7.jpg","featured/brie-8.jpg","featured/brie-9.jpg","featured/brie-10.jpg","featured/brie-11.jpg"],
      replacePhotos: true
    }
  },
  // Points ranking (leaderboard + top-7 carousel). Set RANKING_ACTIVE to false to switch it off.
  RANKING_ACTIVE: true,
  // Sample points for testing only. Keep false so only real points from the sheet are used.
  RANKING_DEMO: false,
  EMAIL: ""           // e.g. "hello@example.com"
};
