# Flexjet crew operations in 3D

A portfolio concept by Manvi Sharma: a three-page 3D site that shows one ops day the way a crew scheduler at a fractional jet operator would see it.

**Live site:** https://maanvisharmaa99-debug.github.io/flexjet-crew-ops-3d/

## Pages

- **Today's operations** (`index.html`): every crew's jet flies its legs over a 3D map of the US. Press play to run the day, or drag the clock. Tail and route colour show the crew's duty status, and trips with no crew fly as red ghost jets. Below the map: open trips against spare crews by fleet, and each crew's duty period.
- **Fleet** (`fleet.html`): six jet types Flexjet flies (Phenom 300, Praetor 500, Praetor 600, Challenger 350/3500, Gulfstream G450, Gulfstream G650) parked on a ramp at real relative size, with published range, speed, seats and fleet counts.
- **Crew legality** (`crew.html`): each crew on duty as a tower of duty hours under a glass ceiling at the 14-hour limit, a legality table, a 14-day crew board and quarter-to-date limits.

## Data

- **Crew, roster and trip numbers are invented sample data**, generated with a fixed seed. They are not Flexjet data.
- Fleet counts come from ch-aviation's report on Flexjet's fractional fleet. Range, speed and seat figures come from Embraer, Bombardier, Gulfstream and Flexjet; the sources are listed on the Fleet page.
- Duty checks follow 14 CFR §91.1059 for fractional programs (Part 91K): at least 10 hours of rest before duty, a 14-hour duty period and 10 hours of flight time for a two-pilot crew.

## Photo credits

The jet photos at the top of every page show real Flexjet aircraft. They come from Wikimedia Commons under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) and were resized and cropped for this site (`img/`). Those image files are shared under the same license.

- Phenom 300, N387FX: Acroterion, [source](https://commons.wikimedia.org/wiki/File:Flexjet_Embraer_Phenom_300_N387FX_BWI_MD1.jpg)
- Praetor 500, N345FX: Tomás Del Coro, [source](https://commons.wikimedia.org/wiki/File:N345FX_Flexjet_Embraer_EMB-545_Praetor_500_s_n_55010105_(54816014182).jpg)
- Praetor 600, 9H-JFX: André Gerwing, [source](https://commons.wikimedia.org/wiki/File:Embraer_EMB-550_Praetor_600_(cn_55020151,_9H-JFX)_2024-07-14_Andre_Gerwing_Collection_ID_021152.jpg)
- Challenger 3500, N220FX: Liam Thompson, [source](https://commons.wikimedia.org/wiki/File:N220FX_(55181966412).jpg)
- Gulfstream G450, N457FX: Acroterion, [source](https://commons.wikimedia.org/wiki/File:Flexjet_Gulfstream_G450_NN457FX_BWI_MD1.jpg)
- Gulfstream G650, N652FX: Dltl2010, [source](https://commons.wikimedia.org/wiki/File:N652FX_(20_Jan_2022).jpg)

## Videos

Each photo has a "Watch it fly" button that plays a YouTube video of that jet type in the air, through YouTube's own embed player (nothing is copied into this repo): Flexjet's official videos for the Praetor 500, Praetor 600 and G650, and spotter videos by planesguy (Phenom 300, G450) and Omar's IDA Aviation (Challenger 350).

## Built with

Plain HTML, CSS and JavaScript, [three.js](https://threejs.org/) for the 3D views and [D3](https://d3js.org/) for the charts, both loaded from a CDN. The US map comes from [us-atlas](https://github.com/topojson/us-atlas). Jets are generic shapes sized to each aircraft type, not Flexjet's livery.

An independent project, not affiliated with or endorsed by Flexjet.
