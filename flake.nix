{
  description = "hovrly-nix-dms-plugin";

  # The inputs are tack pins: declared in .tack/pins.toml, locked in
  # .tack/pins.lock.json. `tack update` moves them; there is no flake.lock.
  outputs =
    { self, ... }@args:
    let
      inputs = (import ./.tack) { overrides = args.tackOverrides or { }; };
      inherit (inputs) nixpkgs;
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "aarch64-darwin"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});

      # nixfmt over every Nix file but tack's generated resolver, which
      # `tack init --resolver` rewrites.
      formatterFor =
        pkgs:
        pkgs.nixfmt-tree.override {
          settings.global.excludes = [ ".tack/default.nix" ];
        };
    in
    {
      formatter = forAllSystems formatterFor;

      # The gate: `nix flake check`.
      checks = forAllSystems (pkgs: {
        # Every Nix file is formatted as `nix fmt` would leave it.
        format = pkgs.runCommand "format-check" { nativeBuildInputs = [ (formatterFor pkgs) ]; } ''
          cp -r ${self} src
          chmod -R u+w src
          cd src
          HOME=$TMPDIR treefmt --ci --tree-root .
          touch $out
        '';

        # The vendored agent kit is unedited, and AGENTS.md's Bindings are complete.
        agent-kit = pkgs.runCommand "agent-kit-check" { } ''
          cd ${self}
          bash ai/sync.sh --check .
          touch $out
        '';

        # The app builds.
        package = self.packages.${pkgs.stdenv.hostPlatform.system}.default;

        # `pnpm test` passes, coverage floors included, with the store tests
        # running in this Electron.
        tests = self.packages.${pkgs.stdenv.hostPlatform.system}.default.override { withTests = true; };
      });

      packages = forAllSystems (pkgs: rec {
        hovrly = pkgs.callPackage ./nix/package.nix { };
        default = hovrly;
      });

      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = [
            pkgs.nodejs
            # The same major the package builds with (nix/package.nix).
            pkgs.pnpm_12
            pkgs.electron
            pkgs.tack
            pkgs.just
            pkgs.gh
            (formatterFor pkgs)
          ];
          # The app runs on the electron above. The electron npm package
          # downloads its own binary the first time anything resolves it, as
          # `pnpm start` does through node_modules/.bin, so point it here.
          ELECTRON_OVERRIDE_DIST_PATH = "${pkgs.electron}/bin";
          # The store tests run the app's code in this Electron.
          ELECTRON = pkgs.lib.getExe pkgs.electron;
        };
      });
    };
}
