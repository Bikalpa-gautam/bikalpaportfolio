# The street server

Keeps six friends, their homes and their messages, and connects them live. It runs on Cloudflare's free plan
(one Worker with one Durable Object); nothing has to be installed.

## Set up, once

1. Make a free account on <https://dash.cloudflare.com> and connect GitHub when asked.
2. Open **Workers & Pages → Create → Import a repository**, choose `bikalpaportfolio`, set the **root directory** to `server`
   and deploy. (`npx wrangler deploy` in this folder does the same from a computer.)
3. In the new Worker open **Settings → Variables and Secrets**, add a **secret** called `INVITE_CODE`
   with at least 8 characters of your own, and deploy again.
4. Copy the Worker's address (`https://naya-bay.<name>.workers.dev`) into `js/server.js` of the site.

The first account made becomes the owner, so make yours before sharing the code. The owner can give a friend a new
password or free a seat from the phone in the game. Once six seats are taken nobody else can join.

## What is kept

Name, avatar colours, home, messages, notes, best race times, hunts and matches won and game progress. Passwords are stored only as salted
PBKDF2 hashes, sessions only as hashes. Voice calls go directly between browsers and are never stored.

`npm install && npm test` runs every rule on this computer.
