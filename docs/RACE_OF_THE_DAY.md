# Race of the Day

Run `npm run dev`. In Race Setup, open **Creator’s camp → Host a race**, choose a passage and open the room. Share its four-digit code. Students use **Join race**, enter a temporary nickname and choose their racer. Up to 32 students can use the same dinosaur. Only the teacher can start or end the room.

For a class on a trusted LAN, start the server on the teacher computer’s private IPv4 address, for example `node scripts/serve.mjs --classroom=192.168.1.25`. Substitute the computer’s actual address. The teacher and students open that same address. The default preview listens on loopback. Browser profiles belong to the game address at which they were saved. A secure context supports importing a backup. A student can also add artwork directly in the workshop on the LAN address.

Each student can use an uploaded drawing on their own screen and choose a stock racer for classmates. Rooms exchange a passage, temporary nicknames, catalog IDs, progress, errors and finish times. Adventure captures appear by their catalog IDs. The teacher and students share a three-second countdown. Students type in Strict mode. Their browsers poll for standings and send progress roughly twice per second. The server orders finishes by receipt after the common start time. Reloading the same tab rejoins its existing seat and restores its acknowledged progress.

The room service lives in memory, expires rooms after two hours and clears them on server restart. Ending a room closes it for everyone. Static hosting shows room controls only when the same-origin room API is available. Solo modes work independently. Classroom results stay in the room.
