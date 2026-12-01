# Adventure pilot

## Play the first encounter

The Field guide opens at level 1. Challenge Pebbleclub in Pebble Hollow, then choose **Saddle & ride Pebbleclub**. Its Club rebound ability activates when you correct a mistyped character. Seven field encounters unlock as you climb, and completed expeditions can return for all seven. The three main trail encounters are still at levels 5, 10 and 15.

Save a nickname in Race Setup and open Adventure. Choose a racer in **Racer, ability & difficulty**, or open the workshop and save a drawing. The first four races last 45 seconds each. At Fern Lookout, finish ahead of Fernflash over 60 seconds with at least the displayed accuracy. **Keep my racer** equips Fern sprint on the drawing. Five consecutive clean words activate it once during the next race.

To jump to Fern Lookout, open the local game in a fresh private browser window. Under **Creator’s camp → Import backup**, choose [Fernflash-Level-5.dinobackup](../tests/browser/Fernflash-Level-5.dinobackup). Confirm the import, then open Adventure. The synthetic **Trail Artist** profile has the purple **Party Hat** drawing, 40 stones and four clears. Backup import replaces the game data in that browser profile.

## What the browser walkthrough covered

| Stage | Observed outcome |
| --- | --- |
| Original game | Captured a portable save from the editor at `fc154f8`. The drawing finished a Championship race in first place at 100% accuracy. The existing Challenge browser check exercised both typing modes, the one-minute clock, best scores and the posting path against a test board. |
| Fern Trail | Four ordinary finishes and a level-5 loss paid 50 stones. Building the watering hole left 20. Winning the same encounter paid 10 and granted Fernflash once. After choosing Keep my racer and closing Chrome, a fresh launch restored level 6, the same drawing bytes, the sprint, the habitat and 30 stones. Five clean words activated the sprint. |
| Full map | Cleared the three encounters with the drawing, played as each capture, switched back and completed the summit. The 15-stop map has three forks and eight possible routes. Forks rejoin on the next stop. |
| Difficulty | Started an Ascension rematch with the collection intact. A controlled 97.2-WPM complex-text sample qualified for tier III. The race engine retains raw WPM and accuracy when effects move the racer. |
| Recovery | Imported the level-5 checkpoint into a separate profile. Concurrent purchases produced one watering hole and one debit. Concurrent settlements produced one capture and one payout. Removed a synthetic drawing blob, relinked the existing racer and verified the replacement’s source bytes and editor settings. Solo racing worked with the room API offline and with Adventure storage unavailable. |
| Classroom | Used the local room service with two Chrome clients as teacher and student, plus 29 simulated HTTP students. A second room stayed isolated. The student's drawing stayed local. The host saw its stock proxy. Checked duplicate names, late joining, countdown and race reloads, and 30 distinct final placements. |

The deterministic room simulation covered 510 progress updates and 510 polls over 0.206 simulated room-minutes. The request and response bodies for those operations totaled roughly 4.1 MB. The live mixed-client exercise used 58 simulated progress updates. These are local pilot measurements. They exclude network headers and production hosting overhead.

## Reproduce the checks

From the release checkout, run `npm test`, `npm run build`, and `npm run dev`. Set `GAME_URL` to the printed local address. The browser checks use Playwright and Chrome. They accept `PLAYWRIGHT_PATH` and `CHROME_PATH` overrides.

```powershell
$env:GAME_URL = 'http://127.0.0.1:4174'
node tests/browser/adventure-tour.cjs
node tests/browser/adventure-recovery.cjs
node tests/browser/mounted-expedition.cjs
node tests/browser/mount-fittings.cjs
node tests/browser/classroom-tour.cjs
```

The campaign walkthrough uses a controlled clock and reduced motion. The classroom walkthrough uses the running room API and its real countdown. The existing Challenge board regression lives in the Games workspace at `dino-challenge-qa/verify.cjs`. No public scores are submitted by these checks.

The fixtures include the original portable save, a fork at level 8, the level-10 and level-15 encounters, and the settled summit. To make another importable checkpoint, choose an unused output filename.

```powershell
node tests/browser/checkpoint.mjs level15 summit-practice.dinobackup
```

The other stage names are `level8`, `level10` and `settledSummit`. Set `UPDATE_TRAIL_FIXTURES=1` when deliberately regenerating checkpoints from the campaign walkthrough.

## Art and tuning

The expedition has ten individual portraits and side-view mounts. The race renderer and Saddlery use the same saddle and rider drawings, with a seat position and girth fitted to each animal. The mounts use static side poses in motion on the course. Three field courses feature Amber Redwoods, Opal Tidepools and Thunderhead Falls. Sanctuary improvements use fixed locations. Pacing, placement thresholds and reward prices are playtest defaults.

