# MVP Development Stages

Build it in small stages. Each stage must end with a working result. Do not ask the AI agent to build the whole app in one prompt. That is how you get 48 files, three auth systems, and one button that does nothing. 🥁

## Stage 0. Prepare the project rules

Before coding, create these files:

```text
README.md
AGENTS.md
docs/
  product.md
  architecture.md
  database.md
  api.md
  deployment.md
```

### `product.md`

Describe only the MVP:

```text
Users:
- Band leader
- Musician with a public link

Band leader can:
- upload audio
- create a project
- create time points
- create time sections
- rename and delete sections
- share a public link

Musician can:
- open the public link
- play audio
- start any section
- loop a section
- change speed
- continue from the saved local position

Important:
- mobile-first
- musician does not need an account
- public page is read-only
```

### Result

The AI agent understands the same product on every stage.

### Done when

* product rules exist;
* stack is fixed;
* naming rules exist;
* the agent knows what is not part of MVP.

---

# Stage 1. Project initialization

## Goal

Create the base application.

## Build

* Next.js;
* TypeScript;
* App Router;
* Tailwind CSS;
* shadcn/ui;
* ESLint;
* Prettier;
* Dockerfile;
* Docker Compose;
* environment validation.

## Basic pages

```text
/
 /dashboard
 /projects/new
 /projects/[projectId]
 /projects/[projectId]/edit
 /s/[shareToken]
```

At this stage, pages can contain placeholders.

## Environment variables

```env
DATABASE_URL=
S3_ENDPOINT=
S3_REGION=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
NEXT_PUBLIC_APP_URL=
```

Use Zod to validate environment variables.

## Result

The app starts locally through Docker.

## Done when

```bash
docker compose up
```

starts:

* Next.js;
* PostgreSQL.

And this works:

```bash
npm run lint
npm run typecheck
npm run build
```

---

# Stage 2. Database and project CRUD

## Goal

Create projects and tracks without real file upload.

## Database tables

```text
projects
tracks
sections
share_links
```

Suggested models:

```ts
type Project = {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
};

type Track = {
  id: string;
  projectId: string;
  title: string;
  audioKey: string | null;
  audioUrl: string | null;
  duration: number | null;
  status: "empty" | "uploading" | "ready" | "failed";
};

type Section = {
  id: string;
  trackId: string;
  title: string;
  startTime: number;
  endTime: number | null;
  type: "point" | "section";
  sortOrder: number;
};

type ShareLink = {
  id: string;
  projectId: string;
  token: string;
  createdAt: Date;
};
```

A time point has:

```text
startTime = 35.5
endTime = null
type = point
```

A time section has:

```text
startTime = 35.5
endTime = 48.2
type = section
```

## Features

* create project;
* rename project;
* delete project;
* see project list;
* create one track inside a project;
* create public share token.

## Result

You can create a project and open its edit page.

## Done when

* data stays after restart;
* project IDs are not simple numbers;
* share tokens are long and random;
* database migrations work.

---

# Stage 3. Audio upload

## Goal

Upload an audio file and connect it to a project.

## Supported formats

Start with:

```text
audio/mpeg
audio/mp4
audio/wav
audio/ogg
audio/webm
```

Common extensions:

```text
.mp3
.m4a
.wav
.ogg
.webm
```

## Upload flow

```text
Browser
  → asks server for signed upload URL
  → uploads audio directly to S3 or R2
  → sends upload result to server
  → server saves audio key
```

Do not send the full file through a normal Next.js request.

## Validation

Add limits:

* only audio files;
* maximum file size, for example 150 MB;
* one audio track per project for the MVP;
* clear upload error messages.

## UI

Show:

* file name;
* file size;
* upload progress;
* success state;
* failed state;
* replace audio button.

## Result

A leader can upload an audio file.

## Done when

* upload works on desktop;
* upload works on mobile;
* refreshing the page does not lose the track;
* old audio is deleted when replaced;
* failed uploads do not create broken database records.

---

# Stage 4. Basic audio player

## Goal

Play uploaded audio.

## Use

WaveSurfer.js with a normal HTML audio backend.

## Player controls

* play;
* pause;
* current time;
* total duration;
* seek by tapping the waveform;
* seek with a progress slider;
* jump back 5 seconds;
* jump forward 5 seconds.

## Mobile rules

* controls must be large;
* important buttons must be at least about 44 px;
* no hover-only actions;
* waveform must support touch;
* controls must stay usable on a small screen.

## Result

The leader can listen to the uploaded track.

## Done when

* play and pause work;
* seeking works;
* current time is correct;
* audio continues after UI updates;
* no full page reload is needed.

---

# Stage 5. Time points and sections

## Goal

Let the leader divide the audio.

## Time point creation

The leader:

1. starts audio;
2. stops at a needed place;
3. taps **Add point**;
4. enters a name.

Example:

```text
00:42 — Bass enters
```

## Section creation

The leader:

1. taps **Set start**;
2. plays or seeks;
3. taps **Set end**;
4. enters a name;
5. saves the section.

Example:

```text
00:42–01:05 — Main rhythm
```

## Editor features

* edit title;
* edit start time;
* edit end time;
* delete;
* reorder;
* tap a marker to seek;
* tap a section to play it.

## Validation

```text
startTime >= 0
startTime < audio duration
endTime > startTime
endTime <= audio duration
```

Do not allow a 0-second section. It is technically a section, but only in the same way an empty room is technically an event hall.

## Result

A leader can create a full track structure.

## Done when

* points are saved in PostgreSQL;
* sections are saved in PostgreSQL;
* markers are visible on the waveform;
* data stays after refresh;
* invalid times cannot be saved.

---

# Stage 6. One-tap section playback

## Goal

Start any part quickly.

## Section list

Each section card should show:

```text
Main rhythm
00:42–01:05
[Play] [Loop]
```

Each point should show:

```text
Bass enters
00:42
[Start here]
```

## Behaviour

### Time point

Tap:

```text
currentTime = point.startTime
play()
```

Playback continues until the user stops it.

### Time section

Tap:

```text
currentTime = section.startTime
play()
```

Without loop, playback continues after the section ends.

## Active state

Show:

* currently active section;
* current playback position;
* playing or paused state.

## Result

The musician does not need to touch the small waveform.

## Done when

* any section starts with one tap;
* any time point starts with one tap;
* active section is visible;
* controls work on mobile.

---

# Stage 7. Loop and playback speed

## Goal

Add the main practice tools.

## Loop behaviour

When loop is enabled:

```text
play from section.startTime
when currentTime >= section.endTime
return to section.startTime
continue playing
```

Controls:

```text
Loop off
Loop current section
Repeat count
```

For MVP, endless loop is enough. A repeat counter can still show how many times the part played.

## Playback speed

Use options:

```text
0.5×
0.75×
0.9×
1×
1.1×
1.25×
```

Keep pitch correction enabled when the browser supports it:

```ts
audio.preservesPitch = true;
```

## Important behaviour

When the user selects another section:

* stop the old loop;
* start the new section;
* use the current speed.

## Result

A musician can practise a difficult part again and again.

## Done when

* loop does not play after the section end;
* loop works after pause and resume;
* speed stays selected;
* changing speed does not reset playback;
* selecting another section changes the loop range.

---

# Stage 8. Public read-only page

## Goal

Share the project with musicians.

## Public URL

```text
https://your-domain.com/s/random-long-token
```

## Public page contains

* project name;
* track name;
* audio player;
* time points;
* time sections;
* play buttons;
* loop controls;
* speed controls.

## Public page does not contain

* upload controls;
* rename buttons;
* delete buttons;
* database IDs;
* admin navigation.

## Security

The public page must use a share token, not a project ID.

Bad:

```text
/s/project-123
```

Better:

```text
/s/5mKq83zW1pN7xR2vL9...
```

## Share controls

Leader can:

* copy link;
* recreate link;
* disable old link.

## Result

The leader sends one link to the group chat.

## Done when

* page works without login;
* page cannot edit data;
* old token stops working after regeneration;
* missing token returns a proper 404 page;
* Open Graph title is correct when shared in Telegram.

---

# Stage 9. Local playback state

## Goal

Let each musician continue from the last place.

Use `localStorage`.

## Save

```ts
type LocalPlaybackState = {
  projectId: string;
  trackId: string;
  currentTime: number;
  playbackRate: number;
  selectedSectionId: string | null;
  loopEnabled: boolean;
  updatedAt: number;
};
```

Possible key:

```text
rehearsal-player:{shareToken}:{trackId}
```

## Save state when

* playback position changes;
* user pauses;
* speed changes;
* section changes;
* loop changes;
* page closes.

Do not write to `localStorage` on every audio frame. Save around once per second.

## Restore behaviour

On page load:

* restore position;
* restore speed;
* restore selected section;
* restore loop state;
* do not autoplay.

Browsers block autoplay anyway, because at some point they developed a sense of self-defence.

## Result

Every musician has personal local state without an account.

## Done when

* refresh keeps playback position;
* closing and reopening keeps position;
* another public project has separate state;
* missing or broken local data does not crash the page.

---

# Stage 10. Mobile-first polish

## Goal

Make it comfortable during real practice.

## Test sizes

```text
320 px
375 px
390 px
430 px
768 px
desktop
```

## Mobile layout

Recommended order:

```text
Project title
Track title
Waveform
Large play controls
Speed selector
Current loop card
Section list
```

## Useful details

* sticky bottom player controls;
* large section buttons;
* prevent screen sleep when playing, where supported;
* clear loading state;
* clear audio error state;
* no horizontal scroll;
* section list is usable with one hand;
* current section is easy to see.

## Result

The app feels like a practice tool, not a desktop admin page crushed into a phone.

## Done when

* it works in Chrome Android;
* it works in Safari iPhone;
* no button needs zoom;
* waveform does not break the layout;
* slow mobile internet has a clear loading state.

---

# Stage 11. Tests and hardening

## Unit tests

Test:

* time format function;
* section validation;
* loop range logic;
* playback state storage;
* share token generation.

## Integration tests

Test:

* create project;
* upload track metadata;
* create section;
* edit section;
* delete section;
* open public link.

## End-to-end tests

Use Playwright.

Main flow:

```text
Create project
Upload audio
Create section
Copy public link
Open public link
Play section
Enable loop
Change speed
Refresh page
Check restored state
```

## Error cases

Test:

* broken audio URL;
* unsupported file;
* file too large;
* upload cancelled;
* missing project;
* invalid share token;
* deleted audio;
* invalid localStorage JSON.

## Done when

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

all pass.

---

# Stage 12. VPS deployment

## Goal

Publish the MVP.

## VPS services

```text
nginx
next-app
postgres
```

Audio files remain in R2 or another S3-compatible storage.

## Deployment files

```text
Dockerfile
docker-compose.prod.yml
nginx.conf
.env.production.example
scripts/deploy.sh
scripts/backup.sh
```

## Deployment flow

```text
git pull
docker compose build
docker compose run --rm app database migration
docker compose up -d
health check
```

## Nginx

Configure:

* HTTPS;
* reverse proxy;
* upload request limits;
* gzip or Brotli;
* security headers;
* correct proxy headers.

## Domain

Example:

```text
rehearse.example.com
```

Use Let's Encrypt for HTTPS.

## Backups

Back up PostgreSQL daily:

```bash
pg_dump
```

Keep several recent copies.

The audio storage does not need VPS backup, but object storage lifecycle and versioning are useful.

## Done when

* HTTPS works;
* public links open from Telegram;
* database survives container restart;
* deployment does not delete user data;
* `/api/health` returns success;
* logs are available;
* rollback steps exist.

---

# Suggested AI Agent Sessions

Use one agent session for each stage.

```text
Session 1: Documentation and architecture
Session 2: Project initialization
Session 3: Database and project CRUD
Session 4: Audio upload
Session 5: Audio player
Session 6: Time points and sections
Session 7: One-tap playback
Session 8: Loop and speed
Session 9: Public sharing
Session 10: Local playback state
Session 11: Mobile polish
Session 12: Tests
Session 13: VPS deployment
Session 14: Real user fixes
```

For every session, give the agent this rule:

```text
Work only on the current stage.

First inspect the existing project and documentation.

Do not rewrite working code without a clear reason.
Do not add features outside the MVP.
Do not add new libraries when an existing library can solve the task.
Keep the project buildable.
Run lint, type checking, tests, and production build before finishing.
Update documentation when architecture or behaviour changes.
At the end, report:
1. Changed files
2. Implemented features
3. Commands executed
4. Test results
5. Known problems
6. Manual test steps
```

# Best release order

The first useful internal version appears after **Stage 7**:

```text
upload
player
sections
one-tap start
loop
speed
```

After Stage 9, you can send it to the drum group.

After Stage 12, it is a proper public MVP.

The most important real test is simple: give the link to three musicians and watch whether they can learn a section without asking you how the interface works. If they ask many questions, the code is not the problem. The product is.
