# Privacy, media and future sync

## Guest mode

Local browser data can be cleared or shared by people using the same profile. Explain this before users rely on stored notes. A backup file is available in the timer settings. It is not encrypted, and the application says so. Restoring keeps the replaced data in the browser, so clearing the site data is the only way to remove everything. Deleting a workspace deletes its tasks and notes at once, and a database that was set aside keeps its own copy. Keep intentions, notes, media URLs and task titles out of logs, analytics, query strings and default page titles.

Treat imports, stored values, Markdown and media URLs as untrusted input. Validate field types, lengths, counts and allowed schemes. Render plain text by default. Disable raw HTML in Markdown and sanitize rendered output. Test malformed backups without touching live data.

## Media review before release

Maintain an asset inventory with source, author, license or owner permission, required attribution and bundled path. For scenes the inventory is lib/scenes/catalog.ts and for sounds lib/audio/catalog.ts. None of the three bundled images and three bundled sounds requires attribution. Do not redistribute media without rights. Do not upload user-selected local files automatically.

- Use official provider interfaces. Recheck [Spotify access](https://developer.spotify.com/personal) and [YouTube requirements](https://developers.google.com/youtube/terms/required-minimum-functionality) at implementation time. Record the review date and supported behavior.
- Load third-party frames only when the user activates that provider. Keep the YouTube player visible and unobstructed during playback. Never extract audio or bypass playback restrictions.
- Prefer curated HTTPS radio sources. Avoid a generic server-side URL proxy. Restrict frame origins to reviewed hosts. A station can have any https address that the person adds. Provide a stop action and remove expired access on disconnect.
- Keep confidential credentials server-side. If authorization is needed, use the provider's supported flow with state validation and PKCE where applicable. Keep tokens out of logs, backups and shared presets.

### Music providers

Reviewed on 2026-12-25 for M7. Built on 2026-12-26 in lib/music/. Scripts and frames of a provider load only after a press, and nothing loads after a page reload.

| Provider | Rules that matter | Consequence |
| --- | --- | --- |
| [YouTube player](https://developers.google.com/youtube/terms/required-minimum-functionality) and [policies](https://developers.google.com/youtube/terms/developer-policies) | At least 200×200 px, 480×270 recommended. Nothing in front of the player. No playback from a player that is not displayed. The page must send its address as the referrer | Approved: the official player, paused whenever it is out of sight |
| [Spotify quota](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security) and [policy](https://developer.spotify.com/policy) | An app in development mode has up to five users, and its owner needs Premium. Spotify sound must not overlap other audio | The Web API and the playback SDK are not used |
| [Spotify embed](https://developer.spotify.com/documentation/embeds) and [widget terms](https://developer.spotify.com/documentation/embeds/terms) | Needs no key and no account in Flow. The player must not be altered or obscured. A product must not integrate Spotify with internet radio or with streams from another service | Requested by the owner: the unaltered embed. **Open risk:** Flow also offers radio and YouTube, which this rule may forbid. Review it before a public release |
| [SomaFM](https://somafm.com/linktous/) | Asks others not to link to its stations because of royalty costs | Not offered |
| [Ambient Sleeping Pill](https://ambientsleepingpill.com/) | Publishes direct links for "Winamp and other players". It has no separate terms for applications | The only example |

Radio Paradise, Nightride FM and Nightwave Plaza were also considered. No permission for other applications was found, so they are not offered.

- YouTube frames come from www.youtube-nocookie.com, and its script from www.youtube.com. Spotify frames and script come from open.spotify.com, which loads another script from embed-cdn.spotifycdn.com. These scripts run inside the page and could read local data, so this is trust in both providers. There is no content security policy yet.
- The name of a pasted link is requested from the oEmbed address of the same provider.
- Before a public release, check what the YouTube policies ask an application to show, such as links to its terms and privacy policy.

A station address must use https and must not contain a password. The browser requests it directly and never through a server, so the station sees the visitor like any website does. Treat the address as private content. It is part of the backup.

## Optional cloud gate

Before adding server persistence, document the data model, authenticated endpoints, ownership checks, retention and rollback. Derive user identity from the verified session. Check ownership on every operation, including nested records, imports and exports. Protect cookie-authenticated mutations against cross-site requests. Separate local caches by account and prevent automatic import on a shared machine.

Use disposable fixtures for migrations and authorization tests. Verify account isolation, session expiry, repeated imports, deletion and recovery from conflicting edits. Never run destructive fixtures against personal data.
