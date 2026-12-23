# reflet-cli

Install Reflet's feedback widget, manage a workspace and hand recording context to a coding agent.

Requires Node.js 18 or later. Run without installing globally:

```sh
npx reflet-cli@latest --help
```

For the `reflet` executable, install with `npm install -g reflet-cli`.

## Set up a widget

Run at the React app root with a public `fb_pub_` key from your workspace settings:

```sh
npx reflet-cli init --public-key fb_pub_your_key --dry-run
npx reflet-cli init --public-key fb_pub_your_key --yes
npx reflet-cli doctor
```

`init` can install `reflet-sdk`, edit the detected entry file and write a public-key environment variable. Review the changes. `doctor` checks local files, not the live service. See [widget setup](https://www.reflet.app/docs/cli#widget) for supported entry points and setup flags.

## Manage feedback

A workspace owner or admin creates a secret `fb_sec_` key in Developers → Keys. Keep it out of browser code and git.

```sh
npx reflet-cli login
npx reflet-cli feedback next --json
npx reflet-cli feedback claim-next --as my-agent --json
```

Login validates the key and saves `~/.reflet/config.json` with mode `0600`. The interactive prompt is not masked. In automation, supply `REFLET_API_KEY` through a secret store instead; it takes precedence over the stored key. `REFLET_API_URL` (or `login --api-url`, which is stored) points at a self-hosted backend origin, without `/api/v1`.

Commands can mutate feedback, create GitHub issues, invite members and publish releases. `release schedule` keeps who will hear about the release unless you pass `--email-subscribers`, `--notify-voters` or `--push-to-github` with `true` or `false`, and answers with who will be told. `claim-next` is a write and moves an item to `in_progress`. `feedback comment` posts an official comment on behalf of the organization. JSON is automatic when piped; use `--json` interactively to retain pagination fields.

## Install agent instructions

```sh
npx reflet-cli agent install --dry-run
npx reflet-cli agent install
npx reflet-cli agent install --global
```

Repository installation writes feedback/live skills and Claude slash commands, replacing differing files, and adds `.reflet/` to an existing `.gitignore`. Global installation writes only the live workflow in your home directory. These commands install instructions; they do not start an autonomous worker.

## Follow a recording

```sh
# Keep this running, connect an app through its devtools, then press Record.
npx reflet-cli live

# In another terminal or from your coding agent:
npx reflet-cli live watch --json
```

On macOS, `live` opens its window as a small floating dial that stays above your apps; elsewhere it opens a Chrome or Edge app window. The local hub hands passages and cited screenshots to the agent. Recording/transcription uses the connected organization's backend, not local-only storage. `watch` writes a cursor and screenshots under `.reflet/live/`; keep this directory out of git. It exits 1 at once when `live` is not running. Ctrl+C (or SIGTERM) requests a recording stop and waits briefly for uploads.

## Reference

The [CLI guide](https://www.reflet.app/docs/cli) is the canonical command-family, workflow, privacy and troubleshooting reference. See the [HTTP API](https://www.reflet.app/docs/api) for endpoints, authentication, pagination and limits.

Use `reflet --help`, `reflet live --help` or `reflet <resource> <action> --help` for flags. API failures print to stderr and exit nonzero; the CLI does not retry them automatically.

## License

MIT
