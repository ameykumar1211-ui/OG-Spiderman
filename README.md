# Skyline Relay 24.0 · The Last Signal

## Peter’s story in V24

**Start at home** on the public page, then tap **Continue**. Peter wakes up in Apartment 14B on his first day at Midtown College. Follow the M14 group messages to make a choice before leaving home. Walk to the lift, ride the bus and investigate the spider in biology class. After the return trip, sleep in Peter’s room and test his powers on the terrace.

**Save knocks** to recognize a distress call under the station and get 15 more seconds during the rescue. **Share map** to have the crew brace one support in advance. Listen on the bus and check the messages after the rescue. Skipping the scene keeps the original difficulty. The timed generator fight, the calendar, the three optional signal missions and both endings still work the same way.

- The public **Peter’s story** route uses a separate campaign checkpoint. It opens at home on its first visit and resumes that run after you leave. Use `?story=home` in a local web build.
- **Previous save** loads the original full campaign in the same browser and device. This is also the default for the PC file, Android app and local web builds. Use `?story=continue` to override a free roam or mission shortcut. Progress stays on the device. City achievements and the recording archive are shared between routes.
- **Night Shift** and **Free roam** are side modes. The optional **Start at home** inside Game modes replays just the origin. Use the public story route to continue past the origin through the full campaign.
- The complete source ZIP includes code, tests, the Android wrapper and bundled assets. Extract it first. For development follow **Build from source** below. To play without building anything, use the browser link.

## Street Life in V23

Choose **Street life** on the public launch page, then tap **Continue** and walk up to a person on the sidewalk. A **Talk** prompt appears when you are close enough. Look for people waiting near the crosswalk. The signal changes, so you may need to move a few steps to meet the next person.

- **Street conversations** open a close view of the speaker if the sightline is clear. The pedestrian turns and pauses, then walks back into the flow of the crowd. Move or turn the camera to leave the shot. On the roadway, the regular camera stays active so you can watch traffic.
- **Clothing and hair** have more variation in dye, hardware, stitching, curls, caps and short hair. The lighting picks up small features at conversation distance.
- **Vehicle lighting** uses the city height field to estimate which blocks appear in glass and paint. Reflected windows are procedural. One shared batch adds tire and chassis shadows. Higher presets use depth and surface direction to darken points of contact.
- **Mobile and PC** can start on the sidewalk using `play.html?quality=auto&view=block&v=24`. Choose `play.html?quality=ultra&view=block&v=24` for the highest setting. The shortcut is free roam. Use **Full story** to continue your campaign.

## Golden Hour in V22

Follow a Golden Hour link below, then tap **Continue**. You start in free roam on a Midtown crosswalk at about 5:25 pm. Head up the avenue to watch shadows move across the pavement. Your existing story save stays separate. **Full story** still loads the campaign.

- On the public site, use `play.html?quality=auto&view=sun&v=24` for adaptive graphics or `play.html?quality=ultra&view=sun&v=24` for the highest setting.
- Look for a patch of sun and a patch of shade along the same sidewalk. People facing direct sun narrow their eyes. People facing away or standing behind a building relax them. A shared sun direction drives the sky, light shafts, building materials and shadow map.
- Walk up to someone and tap **Talk**. Look for glances, speech gestures, a moving jaw and individual expressions. Watches, earrings, jacket details, shoes and fabric finishes vary across residents. Pedestrians make space for each other at crowded crossings.
- The nearest detailed rigs favor the current speaker, mission characters and people in view. The game reuses a set of base faces and varies their appearance. Lower settings keep fewer fully articulated people on screen at once.

## Night Shift in V21

**Try the skyline at night** with `play.html?quality=ultra&view=midnight&v=24` on the public site. Tap **Continue** to arrive on the Midtown training roof in the rain. Hold **Swing** to launch. For the largest release boost, push forward and let go of Swing while the web is taut at the bottom of a fast arc. Release on the way up for more height. Use the standard **Full story** link to resume the campaign, or **Play Night Shift** for the bus rescue.

- The skyline uses instanced towers and stepped crowns. Eight neon designs share a billboard atlas. Roof searchlights and billboard halos use depth-tested additive light, while the moon and streetlights use depth-aware atmospheric scattering. Look past window blinds for office occupants behind desks.
- Standard materials combine surface normals, metal and roughness variation, shadow maps and environment lighting with the room and puddle shaders. Shadows follow a texel-aligned region around the hero. The rainy street, roof or river closest to the player gets a live planar reflection. More distant surfaces use cheaper approximations.
- On desktops with HDR, High and Ultra use Three.js EffectComposer with UnrealBloomPass. Touch devices use it on Ultra. The lighter bloom pyramid handles other supported modes, with bloom off on Low. Auto starts at High on touch devices, lowers resolution under sustained load, then lowers the preset as needed. Fixed presets keep their effects but can reduce internal resolution. Exact frame rates depend on hardware.
- Angular velocity and load track each swing. A slack-to-taut transition computes the instant of contact within the simulation step. Direct swings can catch a visible ledge when no roof corner is in range. Guided swings keep the tested beacon route.
- The waist, upper body and neck follow the pull and motion of the web before the reaching arm is solved. Ankles align with pitched service covers. Wall contact follows climbing distance, and a zip to a roof corner finishes with a crouched stance.

Run `npm test` for simulation and rendering math checks. Run `npm run pc` to build the offline file, or `npm run dev` for development.

## Street detail in V20

The rainy patrol starts between Hudson Press and Metro Cinema at dusk. Walk along the pavement for a close look at the shelves, movie posters, shop lights and reflections. The window displays are scenery. The campaign, college routine and boss sequence are unchanged.

- Cross at a signal and watch the lights change with the traffic. Look for the brake lights on the road, rain on the windshields, working wipers, tyre spray, taxi markings and vehicle plates.
- Check the curb for grates, tactile paving, fallen leaves and drifting steam. Footsteps and landings on wet pavement make ripples.
- People waiting at the crossing shift their weight and glance around. Pedestrians have more variation in their faces, clothes and gestures.
- Turn the camera toward the light to see the suit stitching, raised webbing and lens reflections.

## Swinging and city lighting in V19

**Try a rainy patrol** by opening `play.html?quality=ultra&view=rain&v=24` on the public site. Choose **Continue** to enter free roam at dusk. The normal story link still opens your campaign. Switch to High if Ultra runs slowly, especially on phones.

- **Swing** toward a roof corner and release near the bottom of the arc to carry speed forward. Release on the upswing for height. The new pendulum solver distinguishes taut and slack webs, reels in gradually, and hands movement back to collision handling on contact.
- **Climb** a glass facade to see the hands and feet reach for the wall. A two-joint inverse kinematics solver also follows the web target and the foot trajectory on the ground.
- **Look through nearby windows** from different angles. The glass shader traces the view into a room with furniture, shelves and lights. Rooms in windows are visual detail. The story interiors are still separate playable locations.
- **Fly over the roofs** to see seeded solar arrays and planted terraces. Their geometry shares four instance pools. The training deck stays clear.
- **Watch the road in rain.** PBR materials adjust the gloss of suit fabric and asphalt. A reflected camera captures the active road, roof or river plane. Surface roughness controls reflection blur. Stabilized shadow maps, depth-limited light scattering and multi-scale bloom add depth to the streetlights.

The renderer uses WebGL 2. HDR requires floating-point render targets. Bloom uses three to five levels on Medium through Ultra and is off on Low. Ultra increases shadow resolution, reflection quality and light sampling. The game uses one active planar reflection plus screen-space wet-road highlights. It does not require hardware ray tracing.

## The rooftop opening in V18

The camera follows Peter from the edge of a Midtown roof into free fall and a web swing. The Classic suit shares its rig, fabric, mask and lenses across the opening, title and gameplay. The continuous mesh connects the torso to the arms and legs. It is a 3D adaptation of the supplied suit illustration.

The first launch of V24 plays the film once and preserves earlier story saves. Tap or press Escape, Space or Enter to skip. Players who prefer reduced motion can still choose **Replay opening** from **Game modes**. Returning from a previous pose clears the old joint rotations. If your graphics context is lost, leave the game open while it recovers, or use the reload button to return to your checkpoint.

The web build ships the baked mesh in `public/classic.bin`. Its source is `tools/sculpt.py`. To regenerate the mesh, install NumPy, SciPy, scikit-image and fast-simplification, then run `python3 tools/sculpt.py` from the project root. Normal builds use the supplied binary.

## Classic suit and people in V17

The opening and Peter’s normal patrol now use the same 3D Classic suit. The black chest emblem, red back emblem, shaped lenses and red-and-blue panels are adapted from the front and back views you provided. The older white emblem is still selectable. Story-specific gear is unchanged. The update replays the opening once and retains story checkpoints on the same browser and origin.

Street, campus and story characters use a new atlas of 16 fictional faces, originally generated with OpenAI ImageGen. The shader aligns the eyes and lips with the animated scan. The portrait on Peter’s civilian model is reserved for Peter. Passersby share an underlying rig and draw from a finite set of features, haircuts and clothes. Very distant crowds use simplified silhouettes for performance.

## First launch

On the first visit, the Ameykumar Gujar credit leads into an in-engine dive and swing across Midtown. Tap anywhere or press Space to skip. Devices with reduced motion enabled go straight to the title. Select **Continue** to start the story or load the last checkpoint.

Choose **Game modes** in a story scene or the campaign pause menu. On a keyboard you can also press Escape in **Game modes**. The menu includes **Replay opening**, graphics settings, quick missions and free roam. Replay opening plays the film in place and keeps your saved checkpoint.

## Upstairs in V16

- **Ride the lift** at either end of the apartment stairs. Tap the red button or press L. On floor 14, use **Enter 14B**. You can still climb or descend manually.
- **Walk out of the bedroom** between the curtains. Turn around to come back in. Once Peter has powers, use **Suit up & leap** during a patrol. In free roam you can land on the outside rail platform and use **Enter balcony**.
- **College day** starts at the M14. In the college atrium take the stairs left of Biology 201. Talk to Neel by the library table or Zoya at the photo club.
- **Spoken dialogue** uses Roman-script Hinglish captions and your browser or Android speech engine. Sound starts on by default. Toggle Sound in the pause menu. Speech and pronunciation depend on the voices available on the device. The game remains playable with captions alone. Game controls, news articles and mission instructions are in English.
- Each street walker has a consistent combination of facial features. Cars now merge and wait at lights during M14 journeys. On foot a running hero slides along bumpers. These are contact and traffic rules, with no full crash damage simulation.

## Street details in V15

On a fresh save, select **Continue** and enter the living room. June moves between the kitchen, window, breakfast table and sitting area. Walk up to her to talk. The clock follows the in-game time. Ride the M14 to watch the new tracking shots or skip the trip as before.

In **Free roam**, look for the narrow lanes between buildings. An example runs north–south one block southeast of West 14th Street, near the corner of the Midtown plaza. Look for the painted loading shutters. The bins block walking, so keep to the middle or jump. Choose **Ultra** for the most detailed facades, vehicle trim and cinematic lighting.

A playable, third-person superhero prototype for PC and Android. Defend the emergency network against three monsters, follow Peter and Miles through a four-chapter campaign, swing across a six-beacon relay, fight in a street trial, or visit the neighborhood at street level.

## Start playing

- **PC** — Open Skyline-Relay.html in a recent WebGL 2 browser. The single HTML file contains its game assets. For browsers that restrict local HTML, use the hosted game or serve the production build.
- **Android** — The debug APK bundles the game in a landscape Android WebView. It targets API 35 and needs API 26 or later and a recent WebView with WebGL 2. The app requests no Android permissions.
- **Browser** — The production build includes a manifest and a service worker. HTTPS or localhost enables offline caching. Finish the first load before going offline. After an update, reload once if the older version still appears.

## Night Shift

On the public site, **Play Night Shift** opens the quick mission. Choose **Continue** to start. At the newspaper report, choose **Replay night shift** to try the other route. Returning to the main menu restores the usual Continue action. To link to this mission directly, append `?mission=night-shift` to the game URL.

The last bus has five people on board and there’s a blackout on the way to the clinic. Only one emergency battery still works. The driver, Luis, wants it for his lights. Rosa needs it to reach a repair crew.

Choose **Night shift** in Peter’s journal on days 7–9 or 11–19. For a quick replay, choose **Story missions → Night shift** in **Game modes**. Replay leaves your calendar, relationships and regular save alone. It is separate from the three signal recordings.

- **Luis • headlights** lets the group move faster and follow you from up to 16 metres away. Clear all three lines. In later direct campaign fights, Luis gives you full Focus at the start.
- **Rosa • radio** brings a crew to clear the middle line. Stay within 11 metres of the group. When your health falls below 45 in a later direct campaign fight, Rosa can restore 40 HP once per phase.
- Walk straight ahead along the sidewalk using W or the left stick. Peter matches the group’s pace on the route. Follow the gold diamond if you leave the route. If the group falls behind, return to the lead passenger.
- Watch for **Web line**. Tap the prompt, press N, use View or fire your web. The amber panel turns green and the wire lifts. When the last group reaches the clinic, **Check in with Rosa**. Read the news back in the apartment and visit your partner during street exploration.

The nearby crowd now uses up to five full character rigs with fitted coats, different complexions, shifting gaze, blinks, shoulder movement and foot placement. Additional pedestrians use instancing. Umbrellas clear the camera when they would block the action.

## Three knocks

A backup radio network connects the M14 route, City Hall and Midtown College. You can find these short rescue missions during the campaign or select **Three knocks** in **Game modes**. Replay them in any order. Your fastest time on each mission and the alternate ending unlock are saved on this device. Replaying a scene keeps your story checkpoint.

Follow the gold marker. Tap the prompt near the bottom of the screen, press **N** on a keyboard or **View** on a controller. The web control works too. **Zip closer** aims at the rescue for you. Move into the open if a building is in the way.

1. **The last M14** — Catch Luis on the avenue. Get within 34 m and use **Web brakes** three times. Zip after the bus while the web recharges. Once the bus stops, get within 12 m and **Pull doors open**.
2. **An open channel** — As Miles, catch three falling recorders. Get within 27 m. Watch the height drop below 15 m and press **Catch recorder** before the object hits the ground. If you miss, another one drops. Zip closer between catches.
3. **Across the dark** — In the storm, use **Zip to cable** to land on the first aerial platform. Let go of the stick to perch. Wait for tuning to finish and **Link aerial**. Repeat at the next two masts. Jump to leave a platform.

In the campaign, close each report and continue toward the next story location. To pass over a signal, pause and choose **Skip signal • Fast travel**. You can return for it later. Skipped signals don't count toward the ending.

After restoring all three, reach the last choice or select **Three knocks → Play finale**. Listen to June's voicemail and press **Knock** three times. Use **Next** for the family scene. The credits offer **Breakfast in 14B**, where you can talk to June and check two new neighborhood reports. **Send to New York** still plays the original ending.

## Peter’s calendar

Choose **Continue**. The opening follows Peter out of Apartment 14B and back to school. If you are already further along, **Game modes → Start at home** opens a separate replay of the opening six days. Use **Continue origin** to resume it. That replay returns to the title after Peter’s day-six assignment. **Boss run** goes straight to the monsters.

Follow the gold diamond. Tap the named prompt, press **N** or use **View** on a controller. Drag the right half of the touch screen to look around. On PC, drag the mouse or use the arrow keys. Move with the left joystick, WASD or left stick.

1. **First light.** Leave the bedroom, walk to the apartment door and take the lift down to 314 West. Choose **M14 to college** at the stop. Ride about 580 metres or tap **Skip ride**. Enter Midtown College, examine the spider on the lab bench and watch Peter’s reaction. Walk out through the lab exit. Cross to **M14 home**, get off at the blue awning and choose **Enter building**. Move forward to climb all 280 steps. Move back to descend. Enter **14B** at the top. Talk to June, check the paper or TV and enter the bedroom by the TV. Approach the bed and choose **Sleep until morning**.
2. **The terrace.** Go to the balcony. Choose **Step onto terrace**, test the jump and land on the roof. Tap **Web sensor** to hit the marked receiver. Choose **Leap to Midtown**. Pin the thief with Web within 32 m and choose **Pull bag** within 28 m. Return the bag to Rosa, collect the inhaler and take it to the clinic. Head home to **Change in private**, climb back to the apartment and sleep.
3. **One good receiver.** Catch the M14 and talk to Rina in the lab. Luis gives you 30 extra seconds to destroy the generator. Rosa gives you 40 HP once if health falls below 45. Return by bus. Meet your chosen neighbor at the gold marker. Use **−** and **+** or arrow keys to line up the waves at 100%, then select **Test call**. Luis uses 14·10 and Rosa uses 14·02. Check the news before bed.
4. **Runaway taxi.** Tune the scanner, leave by the balcony and chase the taxi. Web its brakes three times.
5. **Eight fathoms.** After the taxi rescue, tune the scanner and leave by the balcony. Head to the crossing. Destroy the generator as described below. Brace the falling station and recover Jo’s phone.
6. **Front page.** The next morning begins in 14B. Watch Channel 8 and check the paper. Take the lift, ride the M14 and help Dev choose a photo. The people you feature affect coverage, conversations and the tip that points to Aureate Tower. Follow the campaign through Breakwater.

### Between attacks

In a new campaign, the bite happens on day 1. Nautilus attacks on day 5. Sandman arrives five mornings after Nautilus and Pitch ten mornings after Sandman. All earlier story missions must be completed. The separate **Boss run** skips the calendar. Existing saves resume at their current objective. Previous direct-fight cable checkpoints restart the new generator fight.

Peter’s journal covers days 7–9 and 11–19 in a normal playthrough. Read each new clue. Choose a shift, explore home or sleep through a quiet day. Choose **Explore home** to walk around the apartment. The desk reopens the journal. Each finished shift returns you to the bedroom in the evening. Read the Record, watch the Channel 8 bulletin or visit June. Sleep in bed to advance to the next day.

- **M14 to college** lets you attend Rina’s lab and work with Dev. Leave through the lab exit and take the bus home.
- **Stop a theft** takes you to a street crime. Pin the thief with Web, then follow the marker to return the item.
- **Deliver medicine** takes you to the pharmacy and then the clinic.
- A rotating rescue sends you to a fire escape, a blackout or a runaway taxi. Follow the web prompts.

The game saves mornings, evenings and campaign objectives locally. A mid-shift reload returns you to the morning choice. After the bite, named campaign days advance with the story and sleep. In free roam the clock continues through midnight.

In **Explore streets** or **Free roam**, look for blue newspaper boxes with a gold lid near the M14 stops. Tap **Read the Record** to see local coverage. From 06:00 to 21:00, find Luis west of the 314 West stop and Rosa near the Midtown crossing. Visit in plain clothes or wearing the mask for different replies.

## College day

For a regular day on campus, choose **College day** in **Game modes**. Walk toward the M14 stop and board. The bus takes about 73 seconds, slows for bends and waits at a crosswalk. Choose **Skip ride** to arrive immediately. The return follows another street.

Inside Midtown College, go straight through the atrium to **Biology 201** for the story. Rina is on the left and Dev works at the campus newspaper on the right. Help them solve a practical problem by choosing an answer. If you miss, talk to them again. The dialogue, engineering question and newspaper assignment rotate across days.

Walk through the right-hand doors into **Physics 101**. Walk up the center aisle and choose **Join physics class** to take Professor Lin’s optional lessons on turning, pendulums, braking and springs. A wrong answer gives a hint and lets you retry. Check the red door marked **Peter / 14** in the left-hand locker room to review your last completed lesson. Visit the atrium exit opposite the lab for the M14 home.

Completing both jobs earns one class credit and $35 in fictional pay per game day. These totals are saved locally in that browser or app, separately from campaign checkpoints. Leave the lab, walk to the marked stop and ride back. Finish the day in the apartment or start another College day after both tasks. You can also visit the campus in civilian free roam.

## Changing clothes and visiting home

In **Free roam** and **Explore streets**, Peter can change with P or the on-screen clothes button on the ground. Step away from anyone trying to talk to you. You can visit the 314 West lobby southwest of the Midtown crossing. A pause menu shortcut, **Visit Apartment 14B**, also takes you inside.

Walk to Peter’s bedroom scanner in free roam. Each tap of **Tune scanner** selects a theft report. Take the call by leaving via the balcony. Find a phone, groceries or a parcel, stop the thief and return the item. The call ends in free roam and preserves your main campaign chapter. Use the scanner again to pick another report.

## City calls

Pick **Free roam** or **Explore streets**. Tap **City calls**, press **O** on a keyboard or click the right stick on a controller. Choosing a call places you near the incident. You can explore freely while it is active. **Manage call** lets you resume, switch incidents or end the call. Fast travel and switching to the street trial also end it.

- **Runaway taxi** — Follow the cab down the avenue. Web it three times from within 36 meters. Each shot slows it and takes about a second and a half to recharge. Swing to catch up if it gets away. The driver circles the block.
- **Above the smoke** — Rescue three residents in order. The gold marker shows the next person. Approach the fire escape until the **Rescue** prompt appears. For the highest balcony, cross the street and stand just below the resident. The web reaches 26 meters.
- **Blackout** — Restore four rooftop radios. Jump to clear the first roof edge and tap **Zip to ledge** in the air. When you land, choose **Connect relay**. Follow the diamond to the next rooftop. The ledge prompt needs a clear path and appears within 185 meters. You can also swing, glide or climb to each radio yourself. Use Web within 18 meters to connect it.

Watch the Channel 8 report after each call. Each first completion earns seven percentage points of public trust, up to 100%. In Free roam, visit Apartment 14B from the pause menu and check the paper or TV for the latest report. Your completed calls are saved separately from the campaign. Leaving an unfinished call resets its local progress.

## Graphics

Use the graphics toggle in **Game modes** or in the campaign pause menu to cycle through High, Ultra and Auto. Touch devices start on Auto at High and desktop devices start on Ultra. The free-roam pause menu also has Low, Medium and High. Ultra enables up to 1.24× supersampling on a standard-density display, with an 8.3 megapixel desktop ceiling and a 2.18 megapixel mobile ceiling. Where supported, Ultra uses 4096-pixel desktop shadow maps, 2048-pixel touch shadow maps, a larger mirrored image and an 18-step atmospheric lighting pass. Higher settings draw more nearby fire escapes, rooftop water tanks and tree canopies. The 2K brick, concrete and parquet textures are included in every package. Use Auto for an unfamiliar phone or if your device runs hot.

## How to beat Nautilus

**Boss run** jumps to the first monster. Each battle is followed by a street theft. **Resume siege** loads the latest saved phase or street call in this mode. The full story includes these missions with other encounters between them.

In direct combat, the gold power unit supplies all eight arms. The first mission gives you **90 seconds**, or **120 seconds** if you tuned Luis’s radio. The countdown starts when the cutscene ends. Pause to stop the clock.

1. Find the **Power** diamond beside the crossing. Stay within **32 m** with a clear shot. Tap **Web power unit**, use Web (Y) or press D-pad left. The web automatically targets the generator.
2. Watch the hit counter. You need **12 hits**. Web recharges in 2.8 seconds of game time. Dodge the incoming claw and the red warning circles. The sweeps speed up at half power.
3. Use Strike or throw empty vehicles to repel the arms. You can escape down a side street and swing back. The generator remains at the crossing.
4. When the supply breaks, the arms collapse and the fight ends. No finishing strike is needed. If you run out of time, retry with a full timer.
5. In the campaign, web three station supports and pull the worker to safety within 75 seconds. Use **Brace wall** as each line tightens and **Save worker** for the final pull. Recover Jo’s phone and return it to her.

### Sandman and Pitch

Pin the mobile core with Web within 32 m, then hold Strike. Throw a marked empty vehicle at Sandman or web Pitch to interrupt his pull. On **Rescue first**, get within 19 m of the person and tap **Rescue citizen** or **Web**. Finish three phases. A retry resumes at the current phase.

## Optional relay defense

During a monster fight, **Pause → Restart • Relay rules** switches to the longer timed challenge. Use **Restart • Direct fight** to switch back.

1. **Web the attacker.** Use Y, D-pad left or the web icon. With a clear line of sight within 32 m, one shot pins the enemy to the street for up to four seconds and interrupts a close attack. The web shooter recharges in six seconds. A giant can break free when the relay changes.
2. **Strike the moving core.** Hold J, X on a controller or the fist on touch. Watch the core percentage near the network bar. Powers and finishers also crack the core. Parry or dodge warning circles.
3. **Arm the threatened relay.** Follow the marker and stay in the gold ring for about 1.5 seconds. The ring turns cyan. You gain health and energy, and the relay redirects the next pulse at the monster. Hit the core while the relay is armed to restore network health.
4. **Rescue a civilian.** A car overturns during each phase. Move within three meters of the trapped person or use the web button from within 19 meters to pull them clear. Rescue takes priority over web attacks and works during the web cooldown. Each 26 seconds of delay costs 25 network health. A rescue grants health, focus and network repairs.
5. **Protect all three phases.** Each phase takes six successful reflections. Missing a relay costs 24–30% of network health. Later phases give you less time. Losing all health or the network lets you retry from the current phase. Each new phase restores your health and saves your progress.
6. **Help a neighbor.** Web the thief or stop them with melee attacks. Walk up to the marked citizen to return the stolen item. Wreckage from the previous battle stays visible during the call.

| Monster | Attack to watch | Follow-up |
| --- | --- | --- |
| Nautilus | Sweeping arms and a stationary generator | Recover Jo’s phone |
| Sandman | Falling rock and spreading impacts | Bring Nina her groceries |
| Pitch | A line of tar eruptions and a pull toward the core | Deliver Sol’s art supplies |

Automated playthroughs using web pins, rescues, movement, parries, melee, finishers and abilities took 6 minutes 19 seconds, 6 minutes 18 seconds and 6 minutes 15 seconds respectively. These are simulation times with no missed relays. Misses, retries, slow motion and device performance can change your time.

## The Last Signal

The campaign uses the supplied classic suit reference, the two hero designs and the sand giant from the provided screenshots. The story, other adversaries, world layout, script, costumes and mission designs were developed for this prototype. The short campaign uses real-time 3D scenes, captioned dialogue and three original AI-voiced messages from June created with Sound. The rest of the dialogue is text. The game does not use extracted game files.

| Chapter | Checkpoints | What to do |
| --- | --- | --- |
| 01 · A good neighbor | 1–4 | Go to biology lab, return home, gain powers and help Rosa and the clinic. Stop Nautilus, recover Jo’s phone and face Gilt at the crossing. |
| 02 · The borrowed hand | 5–9 | Stop the M14. Visit the workshop and synchronize the prosthesis. Take Miles to City Hall, reach all three civilians and face Prism. |
| 03 · Undertow | 10–15 | Collect the recorders, speak with Lin at Canal Coffee, decode the recording, repair the emergency aerials and face the escapees one at a time at Breakwater. |
| 03 · Street battles | 16–19 | Stop Sandman and Pitch. Return a stolen item to a neighbor after each fight. |
| 04 · The Needle | 20–24 | Assemble the Insulator suit and travel to the street below the Needle. Avoid Meridian’s gravity traps. Take the pulse to the relay, listen to the optional voicemail and choose the public line or the restored backup line. |

- Use **Next** or Enter to advance dialogue. Use **Skip scene** or Esc to get to the objective. Choose buttons with the arrow keys and Enter, the D-pad and A, or touch.
- Follow the gold marker or use **Fast travel** with N, View or a tap. Travel only takes you to the current story destination. It does not clear rescue or combat objectives.
- At a workbench or recorder, enter the displayed order with 1–3 or the buttons. A wrong contact clears the current sequence. The suit automatically equips after assembly.
- In a fight, use J to strike, K to launch, L to dodge, I to parry and U for a finisher. Most story bosses use faster special attacks below half health. Try a ground slam or a healing skill from the wheel. Use Q to switch partners.
- Esc or the pause icon offers **Retry checkpoint** and **Main menu**. Use H to return to campaign selection from free roam. A controller can use Start and select Main menu. Progress saves at the start of each checkpoint on this device if local storage is available. Browser origins, local files and Android keep separate saves. Completing the campaign enables **Replay story** and selects the Insulator suit in free roam.

## City life

**Explore streets** starts outside West End Books. Walk up to a shop and use the on-screen prompt, N or the View button. Book and record stores fill focus. Coffee and bagel shops restore energy. Markets and delis restore health. Approach a pedestrian away from a shop to talk. People in the street are noncombatants. Street life is simulated near the camera. Cars follow light cycles and pedestrians have short ambient responses. Shops support sidewalk interactions without walkable interiors.

**Free roam** starts on the Midtown roof. The pause menu includes graphics, weather and sound controls. The alternate Kestrel and Flux designs are available from the suit selector.

**For the aerial route**, hold left mouse, Shift or RT from the opening roof. Steer or drag the camera to explore freely. For a manual flight through the first wind tunnel, press G on the opening roof.

**For the free-roam trial**, press B or tap the crossed blades. Start with a launcher, then tap strike to stay in the air. Press Tab or tap the wheel to choose an ability or gadget. The simulation slows while the wheel is open.

## Controls

| Action | Keyboard and mouse | Standard gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD | Left stick | Left joystick |
| Look | Drag or arrow keys | Right stick | Swipe the scene |
| Swing | Hold left mouse or Shift | Hold RT | Hold the curved line |
| Jump, double jump or launch | Space | A | Double chevron |
| Zip | Z | D-pad right | Right arrow |
| Toggle gliding | G | D-pad up | Wings |
| Dive | V | Left stick click | Down arrow |
| Air trick | X | D-pad left | Rotation |
| Change clothes | P | D-pad left on foot outside a fight or when prompted | Go casual or Suit up |
| Pull or throw an object | R | D-pad right on foot when a pull is available | Pull bag, Throw car, Throw bus or Throw crate |
| Web pin, rescue or wall grip | Y | D-pad left in combat | Web icon |
| Strike | J or right click | X | Fist |
| Launcher | K | Y | Up arrow |
| Dodge | L | B | Dash |
| Parry | I | RB | Shield |
| Focus finisher | U | Right stick click | Crosshair |
| Enter or exit street trial | B | D-pad down | Crossed blades |
| Ability wheel | Tab | LT | Wheel |
| Choose a wheel action | 1–6, click, or arrows and Enter | Right stick or D-pad left/right, then A | Tap a segment |
| Cancel wheel | Tab or Esc | B or LT | Close |
| Quick power or special | E or F | Open wheel, then X or Y | Wheel shortcuts |
| Switch hero | Q | LB | Paired arrows |
| Cycle suit | C | Pause menu | Hero emblem |
| Toggle rain | T | Pause menu | Pause menu |
| City calls in free roam | O | Right stick click | City calls |
| Map and fast travel | M | View | Folded map |
| Pause and resume | Esc | Start | Pause icon |
| Restart relay | Backspace | Pause menu | Pause menu |

The short touch layout keeps Web, Swing and Jump available while adding Strike and Dodge in combat. Tap **More** to access the advanced layout, including hero switching, parry and air tricks. Use **Less** to switch back. The wheel also works from the main HUD. In the pause menu, the controller D-pad moves selection, A confirms and B returns.

## Traversal

**Swing.** The line attaches to a visible upper corner of an actual building volume. The solver applies gravity, a forward pump, reeling and a unilateral distance constraint. Let go to coast. Steering changes the next anchor search. The line releases when a building blocks it. Holding swing uses wings to cross gaps where no valid corner is available, including over open water. When you face a beacon, guidance helps with heading and glide height.

**Zip and launch.** Aim toward a roof until the small white crosshair appears. Zip, then jump within the last 23 meters or the first 0.46 seconds on the corner. A successful launch adds 9 focus.

**Aim and stick.** Drag to aim the center ring a little above street level on a building. When it lights up, tap Web or Y to pull yourself to the wall. Push up to climb. Jump or swing to leave. In combat the web prioritizes a nearby enemy in front of you. Aim up or away from the enemy to go to the wall.

**Walls and air.** Move into a wall to climb, or diagonally along it to run sideways. Jump to kick off. For a dive catch, release swing in midair, dive, then hold swing again under a visible roof. The catch converts some downward speed to forward momentum. Air tricks cycle through front rolls, barrel rolls and corkscrews. Steer left or right to pick the latter two. Complete the rotation before landing or interrupting it to gain focus.

**Wings.** Toggle wings and follow the cyan lanes on the map. The four Manhattan wind tunnels have directional airflow. Flying with the current provides lift and increases speed. Airspeed and flight state appear above the wheel.

## Combat

**Vehicles.** During monster fights, an outline highlights a nearby empty car or bus. Face one and tap Throw or press R. The vehicle flies above you, then toward the nearest visible core. A car deals 155 damage and a bus deals 205. Both shatter Sandman’s shell in one hit. A successful web pin interrupts Pitch’s tar fissures. Avoid Nautilus’s sweeping attacks and strike between volleys. In relay defense, use those intervals to arm the relays.

**Web pull.** A gold outline marks a loose case within 23 meters. R pulls it to the hero, then throws it at the nearest visible enemy within 31 meters. The impact deals 85 damage. With no enemy in range, the throw follows the camera heading. Cases recharge after 4.6 seconds. Web pins have a separate cooldown. The scripted red bag is pulled gently and carried to its owner. These are targeted interactions with marked items. Cars, furniture and unmarked scenery stay in place.

The Midtown street trial has three waves totaling 12 opponents. Blue rings mark the crossroads. Leave the crossing freely. Press B or use the crossed blades again to exit the trial. During a campaign fight the enemy stays near its target and the network countdown continues while you travel. The regular course still has aerial patrols. The map shows session statistics and fast travel.

- Tap strike for a four-hit chain. The next press can be buffered during an attack. Launch a target to follow it into the air, then strike to juggle. The fourth strike knocks the opponent away.
- A red warning cues a dodge. Evade within the final 205 ms to trigger slow motion and gain 27 focus. Directional input controls the dodge. Gold warns of an armored attack. Parry within 290 ms of impact to counter and stun the attacker.
- At 100 focus, use the finisher within 16 meters of a live target. A finisher defeats a regular target or deals up to 116 damage to a boss. It restores 20 health. Normal hits, counters and traversal tricks grant focus.
- Health is the solid bar, energy is segmented. Energy regenerates. The three gadgets each have an independent cooldown shared between heroes. Hero skills retain separate cooldowns when switching.

| Slot | Peter / Kestrel | Miles / Flux |
| --- | --- | --- |
| 1 | **Steel pinions** deploys four mechanical blades for a multi-target strike. | **Chain arc** links up to five nearby enemies with lightning. |
| 2 | **Overdrive** increases melee damage and speed and repeatedly lashes nearby enemies for seven seconds. | **Thunderfall** slams down and launches enemies around the impact. |
| 3 | **Purify** heals 35 HP, clears incoming bolts and stuns nearby enemies. | **Inversion** draws enemies in and suspends them for follow-up hits. |
| E | **Talon rush** dashes and strikes nearby enemies. | **Arc burst** damages enemies in a wide radius. |
| F | **Tethers** intercept nearby targets for four seconds. | **Cloak** prevents targeting and damage for six seconds. Attacking ends it. |

| Slot | Shared gadget | Effect |
| --- | --- | --- |
| 4 | Snare | Pulls enemies toward a common point and binds them. |
| 5 | Repulsor | Blasts nearby enemies outward and clears close projectiles. |
| 6 | Rebound | Bounces a binding line between up to four targets, stunning them in sequence. |

## Build from source

Use Node.js 22.13 or newer with npm. The automated build was run with Node 24 on Linux.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

- `npm run pc` builds the web app and embeds it in Skyline-Relay.html.
- `npm run android` builds the app and then runs android/build.sh. On Linux, set ANDROID_HOME to an SDK containing platforms/android-35/android.jar and build-tools/35.0.0. Install a JDK with javac and keytool, plus zip. BUILD_TOOLS can override the build-tools directory. ECJ_JAR can point to Eclipse Compiler for Java if javac is absent. The build creates its local development key inside android/out. Keep keys out of source archives. The debug package is for testing, not store distribution.
- `npm run smoke` runs the browser tests against a production build. Set CHROME_PATH to Chromium if it is outside /usr/bin/chromium. The suite starts a temporary loopback server and tests touch, keyboard, a simulated gamepad, fast travel, the pause menu and an offline reload.

The simulation tests cover Night Shift movement, both branches and their saved consequences, both radio choices, local news, day-five support, journal shifts, the campaign calendar, the timer, curb stops, vehicle collisions, the falling facade, signal recovery, blocked early catches, aerial perches, replay isolation, both endings, voice cues, the family reunion, direct damage, monster pursuit, college quizzes, bus trips, moving taxi routes, balcony rescues, assisted rooftop zips, public trust, apartment entry and exit, identity changes, the opening theft, web pulls, geometry, momentum, wall movement, flight, finishers, enemy attacks, all six wheel abilities, all three gadgets, the relay, the three-wave challenge, web pins, civilian extractions, save migration, both mission routes, solo boss order and timing, network damage, theft rescues, hazard timing, checkpoint reloads and the ending. The browser suite also checks the signal missions, audio playback, the apartment epilogue, a round trip through Rina’s class and Dev’s newspaper shift, siege and campaign entry, a shop service, both wheels, the launcher, wing controls, an optional rescue and the rooftop route. Set INPUT_ONLY=1 for an input-only pass that skips WebGL draws.

## Source guide

| File | Responsibility |
| --- | --- |
| src/calls.ts and src/callScenes.ts | Optional emergencies, taxi route, rescue platforms, transmitter connections and trust records |
| src/life.ts, src/school.ts and src/interiors.ts | Day clock, M14 commute, classes, newspaper, scanner, home interactions, stair movement and the opening missions |
| src/home.ts and src/apartment.ts | Apartment geometry, character staging, furniture collisions, camera limits and lobby |
| src/props.ts and src/yank.ts | Case and vehicle selection, web strands, pull and launch motion, impact, recovery |
| src/cityDetails.ts | Instanced fire escapes, facade details, water towers and tree crowns |
| src/layout.ts | Seeded boroughs, building footprints, collision heights, bridge corridors, spawn and route |
| src/frequency.ts, src/transmissions.ts | Backup radio missions, props and replay records |
| src/messages.ts | Voicemail playback and interruption |
| src/story.ts | Campaign scripts, mission progression, local checkpoint state, boss patterns and ending |
| src/night.ts and src/blackout.ts | M14 escort, pace assistance, partner rewards, switchgear and suspended cables |
| src/calendar.ts and src/bedroom.ts | Day planner, street shifts and bedroom furniture |
| src/siege.ts and src/threats.ts | Relay defense, phase timing, boss rigs, moving core, antennae, thieves and return markers |
| src/meeting.ts and src/sidewalkLife.ts | Conversation camera, pedestrian spacing and attention |
| src/carLight.ts, src/fabrics.ts and src/contactLight.ts | Block reflections, garment surfaces and screen-space contact shading |
| src/lighting.ts and src/particles.ts | HDR environment, shadows, planar reflections, fog, color grading and particle pool |
| src/cinema.ts, src/giant.ts and src/sets.ts | Camera staging, articulated giant, laboratory, city hall and rescue markers |
| src/campaignHud.ts and src/story.css | Title screen, dialogue, puzzles, boss health, pause and scene controls |
| src/incidents.ts | Web cocoons, bag pickup, collapsing signals, damaged facades and rubble |
| src/vehicles.ts | Instanced sedan bodywork, tires, glass, lighting and wreck animations |
| src/stride.ts and src/traffic.ts | Gait, moving traffic, player contact and camera clearance |
| src/neighborhood.ts | Neighbor choice, radio field test and news coverage |
| src/streetscape.ts and src/canopy.ts | Streetlamps, hydrants, bicycles, street trees and umbrellas |
| src/street.ts | Streamed citizens, conversations, storefronts, traffic and signals |
| src/game.ts | 90 Hz simulation, collision and relay scoring |
| src/flight.ts | Visibility rays, rooftop selection, cable tension, wind tunnels, zip, tricks and wings |
| src/combat.ts | Attack buffering, aerial chains, defense windows, enemy AI, trial waves, abilities and gadgets |
| src/robots.ts | Opponent rigs, wind lanes, telegraphs and trial markings |
| src/input.ts | Pointer capture, simultaneous touch controls, keyboard and Gamepad API |
| src/hero.ts and src/weave.ts | Procedural mesh rig, suit panels, two loadouts, animation and textile textures |
| src/city.ts and src/materials.ts | Instancing, culling, moving street population, GLSL materials and atmospheric effects |
| src/effects.ts and src/sound.ts | Drones, cable, effects, birds and synthesized action sounds |
| src/hud.ts, src/actionHud.ts, src/wheel.ts and src/style.css | HUD, ability wheels, map, settings and adaptive prompts |
| src/main.ts | Render loop, camera collision, adaptive resolution and preset management |

## Rendering and scope

Monster damage is staged at the intersections. Signal poles fall, vehicles tip over, glass bays collapse and debris scatters. The surrounding towers remain standing. Nearby sedans, taxis and buses use detailed models. Distant traffic uses simplified shapes.

The city spans a 2.592 km square with an abstract grid, three crossings and a distant skyline. Its layout suggests Manhattan, Queens, Brooklyn and the East River. It is original procedural scenery. Buildings, street life, armor, cloth, combat and powers are prototype assets. The main building volumes and road traffic support player collision. Cars and buses have oriented hulls with walkable roofs. The physics uses approximate boxes and has no soft-body crashes. Some decorative objects, pedestrians and bridge structures have simplified or no collision. Cable collision and corner targeting use the main building prisms. A cable releases on occlusion. There is no rope wrapping around multiple corners.

The renderer uses seven visual effects.

- Physically based materials add fabric and rock relief, metal highlights and a GGX specular response on textured wet asphalt.
- Filtered shadow maps follow the hero, with a separate height field for city shadows.
- An HDR sunset panorama supplies image-based lighting on the characters and props.
- A mirrored camera with an oblique clipping plane captures nearby reflections on the river, wet streets and selected roofs. High and Ultra also trace reflected rays against the depth buffer for visible objects on wet roads. The remaining pixels use the planar pass. Raindrops distort the surface. Explore streets begins in the rain. Press T on the street to toggle it. Distant surfaces use less expensive approximations.
- Depth-aware volumetric fog estimates sun visibility using the city height field. Each pixel takes four to thirteen samples depending on the preset.
- A reusable particle pool emits sparks, drifting dust, debris clouds and energy around active relays.
- Color grading warms highlights, cools shadows and rolls off bright areas. Higher presets also use a light bloom and sharpening pass. Half-float rendering depends on browser support.

On High and Ultra, cutscenes use scene depth to soften backgrounds around the focal subject. The camera keeps aiming and combat in focus during play. Nearby trees use individual leaves and branches. Distant crowns use layered leaf textures. Streetlights illuminate the ground after dark. Commuters wait at crossings, check phones and carry umbrellas in rain. Nighttime windows use a mix of occupied floors, individual lights and blinds. The camera tilts with falling recorders and clears ordinary pedestrians from the line of sight. The hero has a reworked flying pose, suit emblem, leg contours and boot tread. Peter has new hair geometry and a listening pose.

The game uses a stylized real-time renderer. The classic suit has sculpted pectorals, shoulders, lats and limbs. Heads share a base scan with varied features. Hair, outfits and movement still have visible limitations at close range. The city, costumes, hair, body rigs and animation are procedural. Peter, June, the thief and nearby pedestrians use adapted scan geometry. People in the distance use lower-detail meshes. The sky and building shaders vary with the clock, including lit windows at night. The lab, stairwell and bedroom use separate interior spaces connected by prompts. There is no path tracing or full global illumination simulation.

Auto mode targets 60 FPS by adjusting resolution, draw distance and population. Choose Low, Medium, High or Ultra in the pause menu for manual control. Compatible touch devices use an ASTC 6×6 panorama, with a JPEG fallback. High or Ultra on non-touch PCs supporting BC1 and textures of at least 8192 pixels generates a full 8192×8192 mipmapped fabric height and roughness texture. This optional texture consumes about 43 MiB of GPU storage plus a CPU copy. Other devices use a smaller repeating weave. The character surface colors and armor are procedural.

Frame rate depends on GPU and browser. A WebGL 2 device with hardware acceleration is recommended. Android device performance, physical controllers, and native WebView execution require hardware validation.

## Additional dialogue

The lines spoken by Rina, Luis, Rosa and Dev are original synthetic performances created with Sound. The shipped clips are edited, level-matched MP3 files. Their playback time drives the four facial animations. The game uses captions for the remaining dialogue and supports muted play.

## Third-party assets

The face mesh and maps use the LPS Head scan by Lee Perry-Smith, © I-R Entertainment Ltd., under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The mesh has been trimmed, resized, reshaped, shaded and combined with original hair and costumes. See public/licenses/sky.txt for attribution and the sources. The converted mesh is included in public/portrait.bin. To regenerate it, run python3 tools/portrait.py with the Three.js LeePerrySmith.glb path. This optional conversion requires NumPy. Peter, Miles and the sand giant are based on the supplied reference images. June is an original supporting character. The opening uses new dialogue and a modeled apartment. Third-party character rights remain with their owners. The sky uses Poly Haven's CC0 Kloppenheim 06 (Pure Sky) by Greg Zaal and Jarod Guest. Three.js is MIT-licensed. Barlow and Barlow Condensed use the SIL Open Font License. Notices are in public/licenses and are included with the builds. tools/sky.py rebuilds the sky assets from the original tonemapped panorama. Poly Haven also supplies the brick, parquet and concrete textures, the HDR environment and CC0 Asphalt 02, Rock Face 03 and Fabric Pattern 07 surface maps. Asset URLs are in public/licenses/sky.txt. Precomputed textures are already included.
