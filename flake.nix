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
        "x86_64-darwin"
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

      packages = forAllSystems (pkgs: rec {
        hovrly = pkgs.callPackage ./nix/package.nix { };
        default = hovrly;
      });

      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = [
            pkgs.nodejs
            pkgs.electron
            pkgs.tack
            pkgs.just
            (formatterFor pkgs)
          ];
          # The app runs on the electron above, so npm must not download the
          # Electron 13 binary package.json names.
          ELECTRON_SKIP_BINARY_DOWNLOAD = "1";
        };
      });
    };
}
