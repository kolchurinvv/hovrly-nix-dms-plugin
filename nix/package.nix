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

  npmDepsHash = "sha256-klpZ5KdbrR7U8xfO+efe/m0GoUqJ+mXgxD03hnvacis=";

  # package.json's postinstall calls macOS's codesign, which may not run
  # here. The app runs on nixpkgs' Electron, never the electron npm
  # package's binary, which that package would download only when something
  # resolves it.
  npmFlags = [ "--ignore-scripts" ];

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
