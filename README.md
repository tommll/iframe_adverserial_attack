# iframe Payment Attack — Demo (educational)

<img width="1575" height="1156" alt="image" src="https://github.com/user-attachments/assets/3dc45b32-8829-4a0d-bd44-ab175bb75847" />

A minimal, self-contained demonstration of the classic **iframe overlay /
clickjacking attack** against a page where a user enters credit-card details,
plus the standard defenses that stop it.

> ⚠️ For security education only. Everything runs locally on `localhost`.
> No real card data, no real network calls — the "exfiltration" is faked in the UI.

## Run

```bash
node server.js
```

Then open the **attacker** site: <http://localhost:8001>

Two origins are served (different ports = different origins, so the browser's
Same-Origin Policy behaves exactly like the real web):

| URL                              | Role                                            |
|----------------------------------|-------------------------------------------------|
| `http://localhost:8000/pay.html`        | SafeBank real payment page — **vulnerable** (framable) |
| `http://localhost:8000/pay-secure.html` | SafeBank payment page — **protected**            |
| `http://localhost:8001`                 | Attacker's "you won a prize" scam page           |

## What to try

1. Open <http://localhost:8001>. The attacker embeds the **real** bank iframe
   as trust bait.
2. Click **😈 Overlay phishing ON**. A pixel-matched fake form appears over the
   real iframe. Type card details — they stream into the *attacker's* panel on
   the right. You never touched the bank.
3. Flip the iframe target to **/pay-secure.html**. The real page now refuses to
   render inside the frame, removing the bait the scam depended on.

## The attack

The Same-Origin Policy already stops a cross-origin parent from *reading* an
iframe's inputs. So the attacker doesn't try to. Instead it does UI redressing:

- **Overlay phishing** — draw a look-alike form (that the attacker fully owns and
  can read) directly on top of the trusted iframe. The victim's keystrokes go to
  the attacker; the real bank never sees them.
- **Clickjacking** (same family) — make the real iframe transparent and lure the
  victim into clicking a button whose action they can't see.

Both rely on the sensitive page being **embeddable at all**.

## The defense

The fix is to forbid framing of the payment page. `server.js` sends these headers
on `/pay-secure.html`:

```
X-Frame-Options: DENY
Content-Security-Policy: frame-ancestors 'none'
```

Either header tells the browser to refuse rendering the page inside any frame.
`frame-ancestors` is the modern, more flexible mechanism (use
`frame-ancestors 'self' https://trusted-merchant.com` to allow specific parents).
`pay-secure.html` also includes a JS framebuster as a fallback for ancient browsers.

Real payment providers (Stripe, PayPal, etc.) send these headers on their
hosted payment pages for exactly this reason.

## Files

```
server.js              zero-dependency static server for both origins
bank/pay.html          vulnerable payment page (can be framed)
bank/pay-secure.html   protected payment page (X-Frame-Options + CSP + framebuster)
bank/style.css
attacker/index.html    the malicious page + live attack controls
```
