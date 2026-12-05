{
  lib,
  buildNpmPackage,
  electron,
  makeWrapper,
  # Also take test/ and run `npm test` against this Electron before
  # installing: the flake's `tests` check. The package itself doesn't.
  withTests ? false,
}:

let
  manifest = lib.importJSON ../package.json;
in
buildNpmPackage {
  pname = manifest.name;
  inherit (manifest) version;

  src = lib.fileset.toSource {
    root = ../.;
    fileset = lib.fileset.unions (
      [
        ../package.json
        ../package-lock.json
        ../app
      ]
      # The tests, and the gate files test/gate-wiring.test.js pins.
      ++ lib.optionals withTests [
        ../test
        ../justfile
        ../flake.nix
        ../nix
        ../.github
      ]
    );
  };

  npmDepsHash = "sha256-uJ7e+FhR/nkNA1G3JteEKthqMwN/dCygruSAQpE540E=";

  # package.json's postinstall calls macOS's codesign, and the electron
  # package's install script downloads Electron 13. Neither may run here:
  # the app runs on nixpkgs' Electron instead.
  npmFlags = [ "--ignore-scripts" ];
  env.ELECTRON_SKIP_BINARY_DOWNLOAD = "1";

  # `npm run build` is electron-builder for macOS; the app ships as source.
  dontNpmBuild = true;

  nativeBuildInputs = [ makeWrapper ];

  doCheck = withTests;
  # Electron needs a writable home; the store tests find it through ELECTRON.
  checkPhase = ''
    runHook preCheck
    HOME=$TMPDIR ELECTRON=${lib.getExe electron} npm test
    runHook postCheck
  '';

  postInstall = ''
    makeWrapper ${lib.getExe electron} $out/bin/${manifest.name} \
      --add-flags $out/lib/node_modules/${manifest.name}
  '';

  meta = {
    inherit (manifest) description;
    homepage = "https://github.com/kolchurinvv/hovrly-nix-dms-plugin";
    license = lib.licenses.mit;
    mainProgram = manifest.name;
    inherit (electron.meta) platforms;
  };
}
