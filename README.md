<a href="https://hovrly.com" target="_blank"><img src="https://ph-files.imgix.net/dc588ff9-9d1b-499f-82f0-4827e3da6c29.png?auto=format&auto=compress&codec=mozjpeg&cs=strip&fit=max&dpr=1" width="100%"/></a>

<a href="https://www.producthunt.com/posts/hovrly?utm_source=badge-featured&utm_medium=badge&utm_souce=badge-hovrly" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=348932&theme=light" alt="Hovrly - A&#0032;tiny&#0032;time&#0032;zone&#0032;clocks&#0032;for&#0032;distributed&#0032;teams | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>

## Download & Install
via Brew
```
brew install hovrly
```
Or
Download App from **<a href="https://hovrly.com" target="_blank">hovrly.com</a>**

## Development

This repository builds on upstream Hovrly. The tools for working on it come
from the Nix flake, whose inputs are [tack](https://search.nixos.org/packages?query=tack)
pins in `.tack/` (see `docs/decisions/D1-nix-dev-environment.md`). The
JavaScript dependencies install with pnpm from `pnpm-lock.yaml` (`just install`,
see `docs/decisions/D3-pnpm.md`).

```sh
nix develop    # Node, pnpm, Electron, tack, just, treefmt
just           # list the commands
just check     # the gate: Nix formatting, the agent kit, the package build, the tests
just install   # the dependencies, from the lock, without install scripts
just test      # the tests and their coverage floors (test/floors.json)
just start     # run the app from source
just build     # the Nix package, into ./result
```

Starting the app, by `just start` or the built package, connects to upstream
Hovrly's servers: its MySQL at `db.hovrly.com` and update checks at
`app.hovrly.com`. Making it fully local is
[#2](https://github.com/kolchurinvv/hovrly-nix-dms-plugin/issues/2).

**Status:** the npm dependencies the app needs in development mode are at
their latest stable releases, Electron's included: `package.json` declares
45.6.1. Under Nix the app runs on nixpkgs' Electron, which is 45.4.1 at the
pin and the newest nixpkgs ships. The dev shell points the npm package at that
binary, and outside Nix npm downloads the declared one (see
`docs/decisions/D2-electron-npm-latest-nixpkgs-binary.md`). A test fails if
the two stop sharing a major version. The macOS packaging tools,
`electron-builder` and `electron-notarize`, are still the versions upstream
left. The package builds, but the app can't work yet: it uses
`electron.remote`, which Electron 14 removed. This comes from reading the
code, since nobody has started the app yet (see above). Porting it to current
Electron is the next step.

AI agents working here follow `AGENTS.md`.

## Contact Us
Telegram — **<a href="https://t.me/hovrly_feedback" target="_blank">@hovrly_feedback</a>**
or
Mail — **<a href="mailto:bolshakov@onmail.com" target="_blank">bolshakov@onmail.com</a>**

## License
MIT
