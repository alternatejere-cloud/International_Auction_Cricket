# International Cricket Auction — Requirements Analysis

## 1. Overview

A multiplayer cricket auction website using real international players. Each room runs either an ODI (50-over) or Test auction with a separate catalogue and virtual purse.

- 252 players per format, regardless of the number of participants.
- 2–8 bidding members, including the host. Spectators do not count toward the minimum.
- Only participating teams appear in room screens and interactions. Unselected nations still appear in the player pool.
- Spectators can watch and participate in shared chat.

## 2. Teams and player nationality

The eight available team identifiers are India, Australia, South Africa, England, New Zealand, Pakistan, Sri Lanka and West Indies. Each can be claimed once per room.

Team names are identifiers only. Any team can buy any player. There are no domestic, overseas or nationality purchase restrictions.

## 3. Player catalogue

Separate ODI and Test catalogues contain 252 real international players each. The same player may appear in both, with independent statistics, tier and base price.

### ODI allocations

| Nation | Total | Batsmen | Bowlers | All-rounders | Minimum genuine WKs |
|---|---:|---:|---:|---:|---:|
| India | 45 | 20 | 17 | 8 | 3 |
| Australia | 45 | 18 | 19 | 8 | 3 |
| South Africa | 36 | 15 | 15 | 6 | 3 |
| England | 36 | 16 | 15 | 5 | 3 |
| New Zealand | 27 | 10 | 10 | 7 | 3 |
| Pakistan | 21 | 9 | 7 | 5 | 2 |
| Sri Lanka | 21 | 9 | 6 | 6 | 3 |
| West Indies | 21 | 12 | 6 | 3 | 2 |
| **Total** | **252** | **109** | **95** | **48** | **22** |

### Test allocations

| Nation | Total | Batsmen | Bowlers | All-rounders | Minimum genuine WKs |
|---|---:|---:|---:|---:|---:|
| India | 44 | 19 | 17 | 8 | 3 |
| Australia | 44 | 18 | 18 | 8 | 3 |
| South Africa | 36 | 15 | 15 | 6 | 3 |
| England | 36 | 17 | 14 | 5 | 3 |
| New Zealand | 27 | 13 | 9 | 5 | 3 |
| Pakistan | 22 | 9 | 11 | 2 | 2 |
| Sri Lanka | 21 | 8 | 8 | 5 | 3 |
| West Indies | 22 | 10 | 8 | 4 | 1 |
| **Total** | **252** | **109** | **100** | **43** | **21** |

Wicketkeepers count within the batting allocation and use Wicketkeeper as their primary role. Each nation needs at least three genuine wicketkeepers per format, with the exceptions listed in the allocation tables. These are catalogue quotas with no three-keeper squad requirement.

The additional India and Australia selections increase each country to 45 ODI and 44 Test players. To keep each format at 252, the ODI allocations for Pakistan, Sri Lanka and West Indies each fall by two. The Test allocations fall by one for Pakistan, two for Sri Lanka and one for West Indies. The smaller countries' player lists remain to be selected.

### Era and eligibility

- Approximately 70% retired legends and 30% active players per format, approximately 176 and 76 respectively.
- Normally at least 10 ODIs or 5 Tests in the relevant format.
- Exceptional international careers may qualify through manual review.
- Domestic-only players are excluded.

### Catalogue fields

Name, nationality, photo where available, primary role, wicketkeeper primary role where applicable, batting and bowling styles, format-specific career statistics, tier and base price.

### Versioning

Each update creates a new catalogue version. New rooms use the latest version. Existing rooms retain their chosen version. Older versions remain available. Lock catalogue and auction settings when the auction starts.

## 4. Player valuation

| Tier | Base price |
|---|---:|
| Marquee | ₹2 Cr |
| Elite | ₹1.5 Cr |
| Gold | ₹1 Cr |
| Silver | ₹75 L |
| Bronze | ₹50 L |

Use hybrid classification. Score each player separately for ODI and Test on a 100-point scale. The score recommends a tier. Manual review may override it with a recorded reason.

| Factor | Maximum | Scoring guidance |
|---|---:|---|
| Career statistics | 35 | Compare format-specific batting or bowling performance with players of the same primary role. For wicketkeepers and all-rounders, consider their primary skills alongside batting or bowling output. |
| Peak performance | 25 | Assess the player’s strongest sustained period in the format, using comparable innings or matches and a meaningful sample. |
| Match-winning contributions | 20 | Consider documented match-defining performances, with extra weight for major tournament and series-deciding matches. |
| Longevity | 10 | Consider sustained international appearances and years of effective performance in the format. |
| Historical significance | 10 | Consider documented records, influence and recognition in the format. |

For each factor, award 0%, 25%, 50%, 75% or 100% of its maximum based on the available evidence, from minimal to exceptional. Use role- and era-aware comparisons. Record the evidence and any missing data. Flag insufficient evidence for review rather than treating it as a zero.

| Total score | Recommended tier |
|---|---|
| 90–100 | Marquee |
| 80–under 90 | Elite |
| 65–under 80 | Gold |
| 50–under 65 | Silver |
| Under 50 | Bronze |

Review borderline scores, missing evidence, unusual careers and disagreements with the proposed catalogue tier. An override must record the recommended tier, final tier and reason. Apply the base price associated with the final tier. Existing catalogue assignments remain provisional until reviewed; do not automatically reprice players. Save approved tiers and prices with the catalogue version.

## 5. Purse and squads

- Each participating team starts with ₹120 Cr in virtual currency.
- Maximum bid for a player is ₹40 Cr. Reaching it closes bidding immediately.
- Deduct winning bids automatically. Reject bids exceeding available funds.
- Teams manage their own spending strategy. The system does not reserve funds for the minimum squad size.
- Each final squad contains 20–25 players.
- Purse rules end after the unsold auction phase.
- Teams may complete their squads through unsold auctions, trades and free-agent claims.
- When trading closes, any team with fewer than 20 players is disqualified and cannot submit a Playing XI. No players are allocated automatically.

## 6. Bidding

| Current bid | Standard increment |
|---|---:|
| Below ₹1 Cr | ₹10 L |
| ₹1–20 Cr | ₹25 L |
| Above ₹20 Cr | ₹50 L |

- Opening bid is the base price.
- Offer standard increments and ₹5 Cr / ₹10 Cr quick bids. No custom amounts.
- Quick bids must meet the minimum valid bid and all other limits.
- Leading teams cannot bid against themselves.
- Validate purse, squad capacity, increment and ceiling on every bid.
- Once a team reaches 25 players, hide its bid controls and reject further bids from that team.
- The first valid server-received bid takes priority.
- All participants see live bids, the leading team and countdown.

### Timer

Default 5 seconds. Available settings are 2, 5, 8 and 10 seconds. Every valid bid resets the timer. Allow a one-second gap between players and a one-second incoming-bid grace period. The host can pause, resume and change the timer. A player with no valid bid is unsold.

- Accept valid bids received by the server during the one-second grace period. Close bidding when grace expires. A valid bid resets the countdown and grace period.
- Pausing freezes the remaining time. Resuming continues from that point. Timer setting changes apply on the next valid bid or next player.
- Reaching ₹40 Cr closes bidding immediately, without waiting for grace.

## 7. Auction sets

Each format has 14 predefined sets. Sets run in the following fixed order.

| Set | Group | ODI | Test |
|---:|---|---:|---:|
| 1 | Marquee - A | 20 | 21 |
| 2 | Marquee - B | 20 | 22 |
| 3 | Elite Batsmen - A | 16 | 20 |
| 4 | Elite Batsmen - B | 16 | 19 |
| 5 | Elite Bowlers - A | 17 | 25 |
| 6 | Elite Bowlers - B | 17 | 24 |
| 7 | Elite All-rounders | 23 | 22 |
| 8 | Wicketkeepers | 20 | 23 |
| 9 | Gold Batsmen - A | 19 | 12 |
| 10 | Gold Batsmen - B | 18 | 12 |
| 11 | Gold Bowlers - A | 24 | 21 |
| 12 | Gold Bowlers - B | 23 | 20 |
| 13 | Gold All-rounders - A | 8 | 6 |
| 14 | Gold All-rounders - B / Bronze Bowlers | 11 | 5 |

| **Total** | | **252** | **252** |

The wicketkeeper set retains the existing wicketkeeper assignments. Group A and B
memberships are fixed in the catalogue, balanced across countries where possible.
The final ODI set includes three Bronze bowlers. Test has no Bronze bowlers in
the current catalogue. Existing prices remain unchanged.

Shuffle players within each set for each room. Catalogue order and bidding order
are separate. Each player appears once in the main auction. Lock set membership
with the catalogue version when the auction starts.

## 8. Room creation and identity

- Guest access only. No accounts, registration or sign-in.
- Host creates a room and chooses ODI or Test and the timer.
- Members join using a room link and code, enter a display name and select an available team.
- Show member names alongside team names and identify the host.
- Start requires at least two bidding members including the host, up to eight.
- Spectators do not count toward the minimum.
- Only participating teams appear in room screens.
- Reconnecting members retain their team, squad and purse.
- Spectators may join at any time. After the main auction starts, new bidding members may join only as replacements for explicitly departed members when a team becomes available.
- Expire rooms after 24 hours of inactivity. Active member use extends the expiry.

### Departure

Temporary disconnection preserves the team. An explicit departure during the auction resets the team, returns its players to the unsold pool and restores its purse. The team becomes available to another member. A disconnected host can reconnect and regain control while the auction continues.

The auction continues during disconnections unless the host pauses it. Reconnecting members return to the current room state and see a connection indicator during interruptions.

If the host explicitly leaves, transfer control to the earliest-joined remaining bidding member. Temporary disconnection preserves host control.

## 9. Host controls

The host can start, pause, resume and end the auction, change the timer, start or skip unsold rounds, remove members, view activity and correct an incorrect sale with a recorded reason. Corrections update affected squads and purses. The host can close trading and XI submissions. The host cannot manually assign players. Use clear confirmation dialogs for important actions.

Require confirmation before ending the auction, removing a member or closing trading. If the host ends the main auction early, move all unauctioned players to the unsold pool for possible nomination.

## 10. Sequential room windows

### 1 — Pre-Auction

Show room code, joining, team selection, spectators, format, catalogue preview, statistics, base prices, purses, rules and readiness. The host starts when the minimum participation requirement is met.

### 2 — Main Auction

Run all 252 players through the 14 sets using the bidding and timer rules. Show only participating teams. Update squads and purses after sales.

### 3 — Unsold Auction

- Available only after the entire main auction ends.
- Host may skip it or run up to two unsold auctions. No third round.
- Members nominate unsold players for each round.
- There is no nomination limit per team.
- The host decides whether to run each unsold round. Members select the unsold players they want nominated.
- Merge duplicate nominations and shuffle the final list when the round starts.
- Each nominated player appears once per round.
- Use normal bidding rules and original base prices.

### 4 — Trade Window

- Participants negotiate player exchanges in private chats with other participating members.
- Provide a main chat visible to everyone.
- No money, purse, prices, positional restrictions or mandatory one-for-one swaps.
- Search each squad by player name. Show selected players separately under **You Give** and **You Receive**. Allow easy removal.
- Both members confirm the same proposed exchange. Changes require both to reconfirm.
- Uneven exchanges are allowed. Neither team may exceed 25 players. Teams below 20 may continue building their squads until trading closes.
- One-sided transfers are allowed when both teams confirm.
- Update squads automatically after confirmation.
- Release players only to make space for incoming players. Released players enter the Free Agent Pool.
- Any participating team with space may claim a free agent without payment or previous-team approval. A player can belong to only one squad.
- The first valid free-agent claim received by the server wins.
- Teams with 25 players cannot claim free agents. Claims require no payment.
- Maintain the 25-player maximum and 20-player minimum for final squads.
- Announce completed trades and free-agent claims in the main chat. Private negotiations remain private.

Example announcement

> 🔄 **Trade completed**  
> India (member_name) receives Steve Smith, Pat Cummins and David Warner.  
> Australia (member_name) receives Virat Kohli and Ravindra Jadeja.

### 5 — Playing XI Selection

- Select exactly 11 players from the final squad.
- Require at least one genuine wicketkeeper and five bowling options. All-rounders count as bowling options.
- Specialist bowlers count toward the five bowling options. Captain and vice-captain must be different players within the XI.
- No impact player system.
- Provide player search, a separate selected XI, live counters, captain and vice-captain selection, and batting order.
- Keep selections private. Members can edit submitted XIs until all participating teams submit.
- Lock and reveal all submitted XIs together. The host may close submissions early. Mark missing ones **Not Submitted**.
- The final screen displays every participating team's XI with team name, member name, captain, vice-captain and wicketkeeper.
- The workflow ends at this screen. No awards or additional results dashboard.

## 11. Chat

Shared chat is available to members and spectators. Private trade chats are available during trading. Keep the latest 50 messages, up to 160 characters each. Show unread counts and clear them when chat opens.

## 12. Design and navigation

Use a clean modern sports style with light backgrounds, navy accents, spacious cards and clear typography. Keep the interface responsive and uncluttered.

- One continuous room interface showing only the current window.
- Separate Auction, Squads, Players and Chat tabs or drawers.
- Compact sticky auction bar showing current player, bid, leading team, timer, remaining purse and bid controls.
- Preserve scroll position, expanded sets, open squad panels and keyboard focus during updates.
- Preserve searches, filters and selected players when bids arrive or the auction advances.
- Update the sticky auction bar in place. Never automatically scroll to the next player or close panels during routine auction updates.
- Close or navigate away from a panel only when the user chooses to or a phase change makes it unavailable.
- Test interaction continuity while browsing sets during live bids and player transitions.
- Avoid showing multiple large panels at once, especially on mobile.

## 13. Hosting

Support local development and testing plus online multiplayer hosting. Members can join from their own devices using the room link and code.

## 14. Non-functional requirements

The following are initial acceptance targets. Measure them during multiplayer testing and record the test devices, network conditions and room load.

| Characteristic | Target |
|---|---|
| Performance | Common interface actions respond within 200 ms under normal conditions. |
| Bidding responsiveness | Accepted bids appear for participants within 500 ms under normal network conditions. |
| Smoothness | Aim for 60 FPS for scrolling and animations on supported devices. |
| Input sensitivity | Bid buttons provide immediate visual feedback and show pending status until the server confirms or rejects the bid. |
| Timer accuracy | The server is authoritative. Clients synchronize periodically with the server timer. |
| Stability | Prevent lost or duplicate bids during normal operation. |
| Scalability | Initially target 20 simultaneous rooms with up to 8 bidding members per room. Validate through load testing and review the target afterward. |
| Reliability | Reconnecting members recover their team and current room state. |
| Network resilience | Show connection status and automatically reconnect after brief interruptions. |
| Mobile responsiveness | Support phone, tablet and desktop layouts. |
| Usability | Keep prices, auction status and bid controls clear and readable. |
| Accessibility | Support keyboard navigation, visible focus and readable contrast. |
| Maintainability | Separate auction, trading, chat and XI logic. |
| Compatibility | Support current Chrome, Edge, Firefox and Safari releases. |

## 15. Open implementation details

- Select and verify the actual player lists for both formats, including genuine wicketkeeping records and era mix.
- Apply the tier scoring and manual-review policy; define exceptional eligibility criteria.
- Validate historical statistics and player image availability.
- Verify the initial performance targets under the stated room load and adjust based on testing.


