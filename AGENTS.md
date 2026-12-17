# EatRight releases

For every user-facing release, including fixes, update What's new before committing and pushing. Bump the version in package.json and package-lock.json and prepend a matching, dated entry in src/app/releaseNotes.ts. Describe all user-visible changes since the last release in plain language. Include these files in the same commit as the changes.

Run `npm test -- src/app/releaseNotes.test.ts` and `npm run build` before shipping. Report the version and a brief summary of What's new when confirming the push.
