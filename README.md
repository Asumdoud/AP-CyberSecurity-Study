# Cyber Orbit

A static, single-player asteroid game with original AP Cybersecurity practice questions for units 1–3: introduction to security, securing physical spaces, and securing networks. The questions are inspired by the [AP Cybersecurity Course and Exam Description](https://apcentral.collegeboard.org/media/pdf/ap-cybersecurity-course-and-exam-description.pdf); this project is not affiliated with or endorsed by College Board.

Answer three randomly ordered questions before each of ten waves. The question bank is reshuffled after all questions have been used. Three correct answers earn two upgrades, two correct answers earn one, and fewer than two earn none. Choose any earned upgrades after the third question. Clear asteroids to advance; hostile ships begin firing after wave 5. Asteroids crack as they take damage, bounce off each other, and bounce off a wall once before wrapping around the field. Larger asteroids do more collision damage. Your hull carries over between waves, so choose repairs when needed. The game ends when your hull reaches zero or you clear wave 10.

Question units and topics are hidden during play. After the mission, open the answer review to see each question's unit, topic, your answer, the correct answer, and its explanation.

Move with WASD or the arrow keys. Aim with the mouse and hold the left button to fire; the ship turns smoothly toward the pointer. Select Dash drive to unlock the dash, then move and hold Shift to use it. After unlocking it, select Upgrade dash to reduce its cooldown. On touch devices, use the on-screen movement and dash controls and touch and hold the game field to aim and fire.

## Run locally

Serve the repository directory over HTTP (ES modules do not reliably work from a `file://` URL):

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. To run the logic and question-bank tests, use Node.js 18 or newer and run `npm test`. No packages or build step are needed.

## Deploy to Cloudflare Pages

1. Push this repository to GitHub and connect it in the Cloudflare dashboard under **Workers & Pages → Create → Pages → Connect to Git**.
2. Select the repository and production branch. Set the framework preset to **None**, leave the build command empty, and set the build output directory to `/` (the repository root).
3. Save and deploy. Cloudflare will provide a `pages.dev` address; optionally configure a custom domain in the Pages project.

There are no environment variables, API keys, databases, or server functions to configure. The optional Google Fonts stylesheet falls back to system fonts if unavailable. Progress is kept only for the current browser session and resets on reload.
