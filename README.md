# Dental clinic website with online booking

A static React + TypeScript + Vite site. Supabase is the database, the login system and the booking rules.
Patients request appointments on the website; the clinic confirms them in the dashboard at `/admin`.

## 1. Set up the database (once)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste all of [`supabase/setup.sql`](supabase/setup.sql) and press **Run**.
   This is the **Full Setup SQL**. It creates the tables, the security rules, the booking checks and sample
   rows (six services, opening hours, clinic details) that you edit later in the dashboard.
   - Run it only on a new project. For a database made with an earlier version of this guide, run
     [`supabase/update-existing.sql`](supabase/update-existing.sql) instead.

## 2. Create your admin login

1. In Supabase go to **Authentication → Users → Add user**, enter your email and a password, and tick
   *Auto confirm user*.
2. Copy the new user's **UID**.
3. In the SQL Editor run (with your UID):

   ```sql
   insert into public.admin_users (user_id) values ('paste-your-uid-here');
   ```

Admin access is decided only by `admin_users.user_id`. Anyone else who signs in sees
"You are signed in, but you are not authorized as an admin."

## 3. Connect the website

Copy `.env.example` to `.env.local` and fill in both values from **Project Settings → API**:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-key
```

Without them the site shows a "not connected yet" page instead of any sample data.

## 4. Run and build

```
npm install
npm run dev      # http://localhost:5173
npm run build    # writes the finished site to dist/
```

Node.js 20.19+ or 22.12+ is required (the versions Vite supports).

## 5. Publish

**Netlify** (live at https://bd-dental-clinic-booking-system.netlify.app): run `npx netlify-cli deploy --prod`
from this folder. It builds with your `.env.local` and uploads `dist/`. [`netlify.toml`](netlify.toml) sends every
page address to `index.html` and sets the security headers below.

**Apache hosting such as Hostinger**: upload everything inside `dist/` (including the hidden `.htaccess`) to
`public_html`. `.htaccess` sends every page address to `index.html`, so `/admin` still loads after a refresh.
The security headers in `netlify.toml` don't apply there.

## Security

The Supabase URL and anon key are inside the website's JavaScript, so anyone can read them. That is
how Supabase is meant to work: the database's Row Level Security decides what the key can do. With it,
the public can read treatments, hours, closed dates and clinic settings, see which times are taken
(never who booked them), and send a booking request, which the database checks and always saves as
pending. Only signed-in staff listed in `admin_users` can read or change appointments and settings.

Never put the Supabase **service_role** key in `.env.local`, in Netlify or anywhere in this project:
it skips every rule.

Already in place on the website:

- Strict security headers in `netlify.toml`: the browser only runs this site's own code, only talks to
  Supabase, only frames the Google map, and refuses to let other sites frame this one. HTTPS is enforced.
- `/admin` is kept out of search results.
- No unsafe HTML, and external links open without access to this page. `npm audit` reports 0 issues.

**Do these once in Supabase** (the website can't do them for you):

1. **Stop booking spam.** In SQL Editor, run [`supabase/security-hardening.sql`](supabase/security-hardening.sql).
   One email or phone can then hold at most 2 upcoming requests, the clinic accepts at most 20 online
   requests an hour, and phone numbers need 6 or more digits. Staff are never limited. Change the
   limits at the top of the file and run it again.
2. **Close sign-ups.** Authentication -> Sign In / Providers: turn off **Allow new users to sign up**.
   Staff accounts are added by you in Authentication -> Users.
3. **Strong staff passwords.** Authentication -> Providers -> Email (or Auth settings): set a minimum
   password length of 12 or more. Give every staff member their own login and a unique password.
4. **Site URL.** Authentication -> URL Configuration: set the Site URL to the live address.
5. **Check the advisor.** Advisors -> Security Advisor: fix anything it lists as an error.

And on your accounts: turn on two-factor authentication for Supabase, Netlify and GitHub, since anyone
with those logins controls the site.

## 6. First things to do in the dashboard

Sign in at `/admin`, then:

- **Clinic settings**: your clinic name, phone, email, address, and **business time zone**.
  The setup uses `America/New_York` as a sample; the dashboard reminds you to change it until you do.
- **Services**: edit names, descriptions, lengths and prices; add your own; deactivate what you don't offer.
- **Business hours** and **Blocked dates**: when patients can book.

## How booking works

- Visitors only see active services and free times. Free times come from opening hours, the service length,
  the slot interval, the booking notice (measured in the clinic's time zone), blocked dates and the
  `get_booked_slots` database function, which returns only dates and times, never patient details.
- The database checks every request again: it sets the status to `pending`, works out the end time,
  and refuses times outside opening hours, too-soon times, blocked dates and overlapping bookings.
- Visitors can send a request but can't read any appointments. Bookings can't be deleted; cancel them instead.

## Editing text and photos

- Headline, short section texts, the currency (`BDT`) and the first day of the week: [`src/config/site.ts`](src/config/site.ts).
- Photos: put files in `public/images/` and change the paths in [`src/config/images.ts`](src/config/images.ts).
  Each treatment card picks its photo by words in the service name (checkup, clean, fill, cosmetic...).
  The current photos are licensed stand-ins from Wikimedia Commons (credited in the footer).
  Photos of your own clinic, reception and team will look better and more trustworthy.
- Dentist profile, Google rating, reviews, smile gallery cases, FAQs and the map: [`src/config/clinic.ts`](src/config/clinic.ts).
- The studio section (story and the four standards) and the gallery heading: [`src/config/site.ts`](src/config/site.ts).
  Its three photos are `studioReception`, `studioRoom` and `studioTray` in `src/config/images.ts`.
- Smile gallery: each case is a before photo and an after photo of the same size, taken at the same
  angle and light, with the patient's written permission. The two demo cases come from other clinics
  (openly licensed, credited in the footer) and only show while `demoMode` is on.

### Placeholder content is never published

While `demoMode` is `true` in `src/config/clinic.ts`, the example dentist, rating and reviews show on the
built site too, with one footer line saying it is a demo. Set it to `false` for a real clinic. Then items
marked `sample: true` (the example dentist, rating, reviews and one FAQ)
show with a yellow **Sample** tag while you run `npm run dev`, and are **left out of the built site**.
Replace each with your real details, delete its `sample: true`, and it appears on the live site.
Copy reviews word for word from Google (with the reviewer's permission); never write your own.

The map searches Google Maps for the address from Settings, without the house number (Google often
can't place a house number in Dhaka and drops the pin elsewhere). For an exact pin, put the clinic
door's latitude and longitude in `map.lat` and `map.lng` in the same file.

Times show on a 12-hour clock (9:00 AM, 4:30 PM). Time inputs in the dashboard keep the 24-hour form
the browser uses.

The hero plays a short muted clip (`public/videos/clinic-720.mp4`, set in `heroVideo` in
`src/config/images.ts`) with a pause button; visitors who prefer less motion see its poster still.
The clip and the dentist portrait are demo stand-ins: replace them with your own clinic and dentist.
