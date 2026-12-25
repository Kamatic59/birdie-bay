# Birdie Bay · Bay workflow

The desktop prototype uses a local group and a shared range display. The research below covers public workflows. It does not establish the exact software version or every screen deployed at an individual venue. For Crush, the venue used here is Crush Golf + Grill.

## What the public sources show

| Step | Evidence | Birdie Bay implementation |
| --- | --- | --- |
| Set up a group | [Topgolf’s visit guide](https://topgolf.com/us/san-jose/experience/) describes setting up profiles and picking a game. Its [account FAQ](https://topgolf.com/us/faq/) describes identifying players on the bay panel and tracking results by name. | A persistent left roster supports one to six local players. Each profile has a unique name, golf-ball character and color. No venue account is needed. |
| Choose an activity | [Crush’s venue description](https://crushgolfandgrill.com/venue-details/) identifies Trackman Range. [Trackman’s bay guide](https://support.trackmanrange.com/hc/en-us/articles/48045744682011-How-Does-Trackman-Range-Work) describes starting a session on a touchscreen, choosing practice or games and viewing tracked feedback. | Select **Games** from the four main menu panels. Select a banner to expand the rules, then press **Start**. |
| Choose the format | [Topgolf’s published promotion rules, section 3](https://topgolf.com/us/promo/pepsi-target-challenge/) identify 10-hit and 20-hit formats for the Topgolf game. [An official game walkthrough](https://topgolf.com/us/play/games/angry-birds/) shows choosing a game, choosing a chapter and setting individual skill levels. | Select **Quick · 10** or **Full · 20**, or set one custom shot allowance for the whole group. Set individual tees or edge distances where relevant. |
| Configure a turn | The [illustrated Trackman Range guide, pp. 16–17](https://hintongolf.se/wp-content/uploads/2022/05/How-to-Practice-with-TrackMan-Range-V1.pdf#page=16) describes rounds of three shots, carry or total distance, stable player order and an overhead view. The guide documents one version of Range. | Choose **1**, **2**, **3** or **5** shots per turn. Games start with 10 shots in pairs and challenges with 5 single shots. Choose a total that gives everyone full turns. Choose **Carry** or **Total** for Target Golf and Long Drive. Press **Enter range**. |
| View feedback | [Trackman’s game descriptions](https://support.trackmanrange.com/hc/en-us/articles/25386875215003-General-Trackman-Range-Games) cover shared sessions, distance, accuracy and edge challenges. Its [bay guide](https://support.trackmanrange.com/hc/en-us/articles/48045744682011-How-Does-Trackman-Range-Work) describes flight, distance and scoring feedback. The [illustrated guide, p. 44](https://hintongolf.se/wp-content/uploads/2022/05/How-to-Practice-with-TrackMan-Range-V1.pdf#page=44) describes a ring scoring breakdown in Rules. | Each incoming attempt updates remaining shots, active player and next golfer. **Rules** explains scoring. **Overhead** changes the camera. Select a target label for a closer view. |
| Compare and repeat | The [illustrated guide, pp. 16–17](https://hintongolf.se/wp-content/uploads/2022/05/How-to-Practice-with-TrackMan-Range-V1.pdf#page=16) identifies leaderboard support and a best-shot distance challenge. | Medal badges display rank without moving players in the sidebar. **Leaderboard** reveals sorted scores and attempts. A finished round offers **Play again** or **Exit game**. |

## A walkthrough without hardware

1. Hover over **Games** and enter the picker. Give each golfer a name, hat and color. Expand **Target Golf** and press **Start**.
2. Select **Quick · 10**, then set one player to the short tee. Leave turns at two shots and check that each golfer gets five turns.
3. Select **Enter range** and press **Test shot**. Open **Stats** to review the flight and compare attempts. Select a different player and check the **Up now** and **Up next** banner.
4. Open **Leaderboard** to compare placings and attempts. Select **Back to range**, then **Rules** to see how the rings score.
5. Select **Exit game** and confirm **End match**. Expand **The Edge**, press **Start**, choose distances and enter the lake course. Return to Target Golf to see the saved settings.

## Reading the stats

The labels and units draw on the [original SkyTrak specification](https://resources.skytrakgolf.com/skytrak-technical-specifications) and [practice range guide](https://resources.skytrakgolf.com/practice-range-guide). **Test shot** uses locally generated launch conditions and an approximate model of lift, drag and roll. The test chooses landing areas to demonstrate the different outcomes. It cannot measure, diagnose or predict a real swing. The camera stays behind the line of play, then holds the landing area still as the ball runs out or checks. Airborne playback uses the supplied or modeled duration. The displayed ball is enlarged for visibility.

## Ball flight

The model integrates launch speed, vertical angle, spin, drag, lift and gravity at 120 steps per second in still air. Its treatment of aerodynamic forces follows the principles discussed in [Aerodynamics of Golf Balls in Still Air](https://www.mdpi.com/2504-3900/2/6/238). The spin axis determines the direction of curvature. The receiver can supply measured endpoints, peak and flight time to constrain the replay. When measurements conflict, landing coordinates take priority.

The [study of golf ball bounce on greens](https://journals.sagepub.com/doi/abs/10.1177/17543371221150289) describes the role of spin and incidence angle in forward and backward bounces. Birdie Bay estimates the run on level turf from remaining backspin, approach angle and horizontal speed. The coefficients, bounce height, spin decay and ground friction are prototype tuning choices. There is no course-specific slope or wind model, and the estimates have not been calibrated against hardware. Edge games score the first landing.

A supplied carry of 110 yards and total of 106.8 yards produces a signed run of −3.2 yards. The Stats panel displays **Roll back** with a positive magnitude. The first two Practice examples curve in opposite directions. The third is a high-spin approach that checks after a small forward hop.

## Implementation choices

The shared 1–99 shot limit, extra turn sizes, full-turn validation, hat designs, course art, scoring examples, medals and match exit confirmation are Birdie Bay design choices. The sources do not verify these as universal venue behavior. Distance and shot totals from hardware require an external receiver. See [README](README.md) for the interface.
