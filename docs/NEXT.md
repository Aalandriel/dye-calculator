# What comes next

Update this file in the pull request that finishes or adds something.

## State on 27 December 2026

- **Web app**: built for all six jobs in the spec, without swatch photos. The sync setting exists but has not been tried against a real CouchDB.
- **Android app** (parked, on the branch `claude/project-thread-hukh4h`): recipes, cube, colourways, search, amounts and stock to mix. It saves nothing yet except the DOS unit (‰ or %), the only setting it has. Tested in a simulator, not yet on a real phone.

## Web app, now

1. **Her changes after trying the new look** on the phone and tablet, and her own version of the bobbin drawing.
2. **Sync** between her devices, see Android step 5 for the open questions. Until then each browser keeps its own records, and moving them means export and import.

## Android, when it resumes

Starts when she is happy with the web app, and follows its design. Probably from scratch: the parked branch is there to look things up in.

1. **Try it on her phone** over USB and fix what that shows.
2. **Saving and import**: keep the documents in [DECISIONS.md](DECISIONS.md) on the device, unchanged, so they can sync later. Import and export the web app's JSON file. The other settings editable, and the DOS unit moved into the settings document.
3. **Runs, Prepare and logging a pass**: the jobs done at the pot, so the reason for having the app.
4. **Yarn** stock, and splitting a skein.
5. **Sync**: CouchDB on the Windows PC. Settle first how CouchDB is installed and reached on the home network, and which way the Android app replicates. Check that any library considered still speaks CouchDB's own protocol. The web app is served over HTTPS and the PC's CouchDB is plain HTTP, so check what browsers currently allow. Keep both versions of a record that was changed on two devices, and never lose one silently.
6. **First release**: she makes the signing key, see [android/README.md](../android/README.md). Google is extending its developer check for directly installed apps to all countries during 2027, so look up what that asks for.

## Later

- Swatch photos, then perhaps a colour measured with an NFC colour reader.
- Automatic tests for the web app. Today only the dye maths is covered, through the Android tests.
