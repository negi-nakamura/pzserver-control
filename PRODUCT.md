# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, Zod, jose. Deployment target: Vercel.

## Users
The server owner operating their Project Zomboid server from desktop or a 360px mobile browser.

## Product Purpose
A private dashboard to run, stop, restart, issue supported commands, and read logs from the existing Node.js container agent.

## Capabilities and Constraints
Username/password login only; no registration. One configured administrator, no database.
Connect to the local agent first. ACI integration is deferred.
Stop only stops the game; the local agent remains online. The website cannot start a stopped local Docker container.
Agent credentials remain server-side. The website lives outside the game installation and mounted save directory.

## Brand Commitments
Project name: pzserver-control. Dark-only neutral surfaces without green tint; blue primary; zero border radius everywhere. Simple and responsive down to 360px.
Use shadcn preset b1Zh6vFgW (base-lyra, neutral/blue, Oxanium, Tabler icons).
Login visibly contains only Username, Password, and Login; no registration, header, icon, visible heading, slogan, footer, or decorative copy. Error and pending states remain functional.
Dashboard presents direct controls, commands, status, and logs without side notes or decorative copy.
