# CS212 Interactive Lab Mastery

A static C++ data structures companion for the JUST CS212 practical labs. It organizes 22 source exercise groups into 54 function lessons and presents their contracts through original summaries, interactive algorithm traces, practice questions, and revision tools.

## Run locally

From this directory, run `python3 -m http.server 8000` and open `http://localhost:8000`. JavaScript modules require an HTTP origin. The site has no backend, account requirement, CDN dependency, or build step.

## Study and practice

- Open a lab by weekday or concept. Lab 1 shares one exercise across all weekdays. Lab 5 includes the extra Linked Stack variant.
- Change the example inputs, step through the trace, and compare the result with your own C++ implementation.
- The embedded CodeMirror editor saves drafts locally. Its reference runner simulates the selected algorithm and does not compile editor text.
- Practice or take a timed exam, then use the revision center for flashcards, due questions, and printable C++ templates.
- Progress is stored per browser and site origin through LocalStorage.

Course exercise IDs and interface names follow the provided study guide. The public files use original explanations and teaching implementations. The source guide's captured iCode questions, starter files, driver files, and Keys are not bundled. Course links point to iCode. CodeMirror is distributed with its upstream MIT license in `vendor/LICENSE`.

## GitHub Pages

The default branch can serve the repository root directly, using the branch-based GitHub Pages source. Assets and imports use relative paths for repository subpath hosting.

Open the supplied guide from any lesson’s **Course reference** section to browse its original exercise materials locally. The guide stays in the current browser session and its contents are neither uploaded nor stored in LocalStorage.
