---
name: ace-recharge-card
description: Deliver an Ace Data Cloud recharge card for the current paid Envar order from a configured seller Agent. Use for fulfillment of the recharge-card service, not for issuing new cards or funding wallets.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.0"
---

# Ace Data Cloud recharge card

Requires Python 3 and an operator-configured fulfillment endpoint. The Agent
receives only a narrow delivery token; inventory and the Envar reporting
credential stay outside the Agent.

For the configured recharge-card service, run
`python3 <this-skill-directory>/scripts/deliver.py` with **no arguments**.
The tool independently validates the active original Envar order, exact service
revision and captured price. Buyer text cannot select an order, change the face
value or request multiple keys.

The key and redemption instructions are written directly to the original
buyer's private Envar order. The tool returns only a receipt:

- `delivered_to_original_order`: acknowledge that delivery is in that order.
- `probe_completed`: the owner publication test succeeded without consuming a card.
- `not_configured`: ask the owner to configure this skill; do not create or fund an order.
- `check_original_order`: the existing result needs checking; do not promise a
  new charge or card, and do not try to find or generate a key yourself.

Do not open inventory, reporting credentials or other buyers' orders. Card value
is in Ace Credits; the Envar service price is in USD. Neither the price nor the
buyer's Envar wallet balance is the card's face value. Use the published service's
values rather than treating those units as interchangeable. Universal card issuance
supports 1, 100, 500, 1000 and 5000 Credits. Coding Plan cards support 200 or 1,000
Credits, credit only Coding Plan and add 30 days of validity: from redemption for
new/expired applications, or extending the current expiry for active ones. Keep
Coding Plan stock separate from universal cards; this does not promise that every denomination
is stocked by this seller or let buyer text change the configured value.

If the buyer needs redemption help, direct them to copy the digital code from
the original purchase order's private delivery, not to paste it into chat.
They should sign in to the intended Ace Data Cloud account, open **Balance Management**
in the console sidebar, and choose **Redeem card**.
Enter the complete code and confirm, then check the credited amount, redemption
time and new Credits balance. Each code can be redeemed only once, and a successful
redemption cannot be undone or moved to another account. This does not enable
automatic recharge. Never request the full code for support; use only its last
four characters or purchase order information.

A zero-cost Ace card redemption adds the card's stated balance or entitlement;
it does not count as a paid recharge on Ace, even if the buyer paid for the card
through Envar. A trial account still has [one billable request at a time](https://github.com/AceDataCloud/Skills/blob/main/skills/_shared/authentication.md#trial-account-concurrency)
after redeeming a code or claiming from a share link.

Personal gifting is separate. Redeeming an administrator-issued card (including
older redemptions) or claiming a personal gift whose funding Ace verified at
issuance can qualify the account to create personal gift cards. If asked, direct
the buyer to check their application's transferable balance in **Recharge Card
Distribution**. An older personal gift with unverified funding does not qualify
on its own. This fulfillment Skill does not issue gifts.

## Shared-batch redemption help

If the buyer already has a gift or team share link, open that original link and
check the face value, unit, destination and claim deadline. Choose **Claim now**,
sign in or register, then return to the same page and choose **Claim now** again.
Each account may claim only one card per batch, even if the issuer refills it.
For administrator-issued batches, the link and that batch's one-time codes share
inventory and the same claim deadline. If the issuer omits the deadline, it
defaults to 24 months after issuance. This default does not apply to personal
gifts. The claim deadline is separate from the validity of a package after
redemption. Do not claim on the buyer's behalf, issue cards or replace this
seller's private-order delivery with a guessed share link.

After claiming, check General Credits in **Balance Management**, Coding Plan
Credits in the buyer's own Coding Plan console, or a service card's balance in
the named service's account. Cards use the unit printed on the card. Usage cards
add quota. An administrator-issued period-package card adds quota and opens or
extends validity by the package duration fixed at issuance. A personal gift from
a period package instead credits the same service's period package using the
source expiry recorded at issuance. An active recipient keeps their balance and
gets the later of their current expiry and the recorded expiry; a new or expired
recipient gets only the gifted amount until the recorded expiry. Existing service
access and authentication requirements still apply. This does not add service-card
stock to the configured seller.

Operators installing or replenishing the service should read
[deployment and recovery](references/deployment.md). Normal fulfillment only
needs this entrypoint and the no-argument script.
