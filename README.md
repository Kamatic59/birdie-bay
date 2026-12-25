# Birdie Bay

Birdie Bay is an offline desktop golf simulator prototype with three games, three challenges, a practice range and a three-hole course for one to six players.

![Birdie Bay game menu](design/screenshots/Birdie-Bay-menu.png)

## Open on another PC

1. Select **Code → Download ZIP** in GitHub and extract the whole ZIP to a local folder, or clone the repository. Keep the folder if you plan to edit the interface.
2. Open **Birdie-Bay.html** in desktop Chrome or Edge. The app includes its art, fonts and 3D library. It runs offline without an installer, web server or package download.
3. Use the full-screen button for a simulator display. The courses require WebGL 2. If the course cannot open, check that browser graphics acceleration is enabled.

This desktop prototype runs without a connected tracker. **Test shot** simulates a swing, its flight and stats locally. The example data is generated for the demo. The included interface is ready for a separate receiver. No SkyTrak communication is installed. See [Bay workflow notes](WORKFLOW.md) for the research and design choices.

## Start here

1. Birdie Bay opens on the main menu. Its four panels show live 3D views of the courses. Move the pointer across the art to pan the camera. Hover or use the arrow keys to expand one slightly, then click or press Enter. The flag, windmill, Ferris wheel and gondolas animate on their respective panels. Reduced motion leaves them still. The top-left player button manages your group. Fresh sessions start with one player. Saved groups return with their hats and colors.
2. For a quick test, choose **Practice** and then **Test shot**. Try three shots on a fresh range for a right curve, a left curve and a high-spin wedge that rolls back. Watch the flight, then open **Stats** on the result strip. Arrows move between shots. **Reset test** clears the simulated round for that activity. Use the speaker button to mute effects and **Settings** to change units or reduce motion.
3. Choose **Games** to play Target Golf, Long Drive or The Edge. **Challenges** contains Gold Rush, Power Ladder and Safe Zone. **Course Play** opens Clover Coast. Finish each of its three holes by reaching the green. No putting is required. Additional slots marked **Coming soon** are placeholders.

## Walk through a game

- Edit a player or use **Add player**. Each of the one to six players has a distinct golf-ball character, hat and color.
- Click a game to expand the rules and **Start**. Scroll the list to browse the other games. All three modes open setup. Choose **Quick · 10**, **Full · 20** or type any whole number from 1 to 99. This one shot count applies equally to every golfer.
- Choose 1, 2, 3 or 5 shots per turn. Games default to five turns of two. Challenges default to five turns of one, with presets of 5 and 10 shots. Every turn must be full. If you pick 10 shots in turns of three, select **Use 9 shots** or **Use 12 shots**, or change the turn size. The setup shows each player’s turns and the combined shot count. For older saved rounds, the game keeps the shot allowance and replaces an incompatible turn size. Target Golf also has individual tees. The Edge has individual cliff distances. Target Golf and Long Drive allow carry or total distance. Confirm with **Enter range**.
- The left panel stays in turn order. Badges indicate rank. The highlighted row and lower banner identify the current player, shot within the turn and who follows. The board shows everyone's remaining shots. Click a name to switch the active player without recording a shot. The roster locks when you start. To change it, finish or exit the match and use the player list in the picker or main menu.
- Use **Preview scores** to see a sample board with illustrative progress. **Hide sample scores** restores the empty board. This static preview stays out of the data interface. Starting a test shot replaces the sample scores with a simulated round.
- Open **Leaderboard** to see sorted standings and shots used. Higher scores win Target Golf and Long Drive. Lower distances win The Edge. Ties share the same rank. Distance ranks use the original measurements. Close results show up to four decimal places. **Rules** shows scoring and rotation. Switch camera views, or in Target Golf select a target label for a closer look.
- **Exit game** opens a confirmation during a match. **Keep playing** returns you to the same turn and resumes any shot in flight. **End match** discards that round’s scores and history but keeps everyone in the group. **End practice** works the same way. After the last shot, choose **Play again** or **Exit game**. Reloading the page also clears the live round.
- Player profiles, game options, units and motion preference are saved locally when browser storage is available. Use the same browser and file location to keep them. Copying the ZIP to another computer starts a fresh group.

## Edit and rebuild

Open [the match audit](design/Birdie-Bay-Audit.html) for before-and-after screenshots. Run `node test-round.cjs` to check all 396 shot and turn combinations, the nearby totals and the six game and challenge defaults.

Use the extracted folder as your working copy. Change the files under `src`, run `node build.cjs` from that folder with a recent Node.js installation, then refresh the HTML file. The build overwrites `Birdie-Bay.html`. No npm install is needed.

| File | Purpose |
| --- | --- |
| `src/adapter.js` | Public UI interface and starting point for the receiver integration |
| `src/lounge.js` | Roster, persistence, menu, player settings, scores and turn display |
| `src/picker.css` | Illustrated game, course and challenge choices, expansion and Start button states |
| `art/course-map.png` and `art/identity.png` | The contour map and wordmark |
| `art/golfers.png` | Eight golf-ball portraits used in player selection, scores and turns |
| `src/tour.css`, `src/golfers.css` and `src/broadcast.css` | Menu and shared controls, player selection, match setup and scoreboard styles |
| `design` | Eight course studies, in-game screenshots, four UI studies and ImageGen prompts |
| `src/round.js` and `src/round.css` | Shot allowances, setup, turn order, standings, rules and results |
| `src/hub.js` and `src/activities.js` | Main menu, Practice, Challenges, Course Play and the scorecard |
| `src/shots.js` and `src/motion.js` | Simulated shots, stats history, transitions and optional sound effects |
| `src/menu3d.js` | Live 3D previews with one WebGL renderer for all panels on a menu |
| `src/trajectory.js` | Launch integration, shot shape, distance estimates and signed run |
| `src/club.css` and `src/refine.css` | Shared typography, color and controls |
| `src/world.js` | Three.js terrain, targets, animated landmarks, sky, water, shadows and gameplay and preview cameras |
| `src/avatars.js` and `src/common.js` | Player illustrations, mascot and icons |
| `src/shell.html`, `src/base.css` and `src/lounge.css` | Document, desktop layout and styles |
| `art`, `fonts` and `lib` | Menu illustrations, bundled fonts, Three.js bundle and applicable licenses |

## Hook up the data later

Use `window.BirdieBay` from the browser context. Add your bridge at the end of `src/adapter.js` after `hub()`. Read `session()` at startup and subscribe to `birdiebay:change` on `window` for navigation, roster and active-player changes. Its `event.detail` contains the new session. Read `session()` again when a result arrives.

- `session()` returns a copy of the active `mode`, `players`, `activeId`, `nextId`, `unit`, `connected`, `menuOpen`, `course`, `scores`, `shotLimits`, `shotsLeft`, `shotsPerTurn`, `turnsPerPlayer`, `turnNumber`, `shotInTurn` and `distanceType`. It also reports `page`, `busy`, `testMode` and `lastShot`. Discard test results in any integration. The interface rejects `present` during a simulated round. Call `connected(true)` before forwarding device data. `shotLimits` and `shotsLeft` contain null values in unlimited practice and on the course. In games and challenges, `turnNumber` and `shotInTurn` start at 1 and are null after the final shot. All three new turn fields are null in practice, on the course and in the menus. `distanceType` is `carry` or `total` during play. A null active ID indicates the lobby or a completed round. `nextId` is the next other golfer once the current turn ends, or null. The two shot maps and the score map use player IDs as keys. Each profile has an `id`, name, icon index (`face`), color index, tee (`targets`) and edge distance (`edge`). Each person receives the same initial shot limit for a game.
- `connected(true)` sets the tracker status to waiting. Call `connected(false)` on disconnect. A connection clears simulated rounds and disables test shots. Only set this flag when a receiver is ready.
- `setPlayer(id)` selects an eligible player when no dialog is open. Each golfer keeps the shots already used in their turn.
- `setScores({game, values})` updates totals without spending shots or advancing turns. Pass an object keyed by player ID. Omitted entries keep their scores. Each supplied number replaces the previous value.
- `present({game, playerId, score, carry, offline, apex, caption})` records **one** attempt. Wait for `busy` to be false and close any dialogs before sending. Pass the updated total or best result, or `null` for a miss that leaves the previous score unchanged. A successful call spends one shot, advances when a turn ends, skips finished players and signals the new state. Deduplicate measurements in the receiver and call once per physical shot. No additional `setPlayer` call is needed for normal rotation.
- The last four fields are optional. Send carry and lateral offset together for replay, or send speed and launch with spin and direction. With enough launch data the app estimates missing carry, lateral offset, peak, descent, duration and total. Supplied values take precedence. The `estimated` array in `lastShot` lists inferred fields when present. The Stats panel marks estimates. During replay, `busy` is true and the current turn is locked. Scoring and turn changes occur after the ball stops. Reduced motion and score-only updates are immediate.
- `clearScores()` resets the current game's scores, used shots and turn order. Choose consistent distance settings within a round to keep the leaderboard comparable.
- Optional fields on `present` include `total` in yards, `ballSpeed` and `clubSpeed` in mph, `launch`, `sideAngle` and `descent` in degrees, `sidespin` and `backspin` in rpm, and `duration` in seconds. Positive side angle, lateral offset and side spin point right. Use a total below carry for a shot that rolls back. The adapter reports `roll = total − carry` in yards. Unknown measurements show a dash. Player selection and score methods return true on success. A mismatched game, invalid ID or invalid score is rejected. `present` also rejects inactive players and open dialogs.

| Game ID | Score to send | Display before first result |
| --- | --- | --- |
| `targets` | Total points, integer from 0 to 99999 | 0 |
| `drive` | Longest carry or total distance in yards | — |
| `edge` | Smallest safe distance short of the edge in yards | — |
| `gold`, `ladder`, `zone` | Total challenge points | 0 |
| `practice` | Rolling average carry in yards | — |
| `course` | Send `score: null`, `carry`, `offline` and preferably `total`. Birdie Bay counts strokes and determines green arrival. | 0 |

All distances supplied to the interface are in yards. The app converts distances to meters if selected. Carry, total and distance scores accept 0–650, `offline` accepts −400 to 400 with positive to the right, and `apex` accepts 0–220. The current player's course includes `edge` and `targets`. Each target has `x` to the right, `y` downrange, `base` points and `radius` in yards. These are layout values for integration. For the three original games and challenges, the external game logic decides how each measured shot scores. For Course Play, each turn is aimed toward the green. The interface uses the final location to update remaining distance and ends the hole within a 14-yard radius. Everyone on the green advances together.

For example, call this function once from the receiver after validating a shot and computing the updated result. Bind the game and player when capturing the measurement. Handle a false response before accepting a new shot.

```js
function showPlayerResult(game, playerId, score) {
  const bay = window.BirdieBay
  return bay.present({ game, playerId, score })
}
```
