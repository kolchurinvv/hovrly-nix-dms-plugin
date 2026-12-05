{
  lib,
  stdenv,
  electron,
  fetchPnpmDeps,
  makeWrapper,
  nodejs,
  pnpmConfigHook,
  # pnpm's store format changes between majors, so pin one (D3). The dev
  # shell uses the same.
  pnpm_12,
  # Also take test/ and run `pnpm test` against this Electron before
  # installing: the flake's `tests` check. The package itself doesn't.
  withTests ? false,
}:

let
  manifest = lib.importJSON ../package.json;
  pnpm = pnpm_12;
in
stdenv.mkDerivation (finalAttrs: {
  pname = manifest.name;
  inherit (manifest) version;

  src = lib.fileset.toSource {
    root = ../.;
    fileset = lib.fileset.unions (
      [
        ../package.json
        ../pnpm-lock.yaml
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

  # Fetched from the manifest and the lock alone, so a change to the app or
  # the tests doesn't refetch them.
  pnpmDeps = fetchPnpmDeps {
    inherit (finalAttrs) pname version;
    inherit pnpm;
    src = lib.fileset.toSource {
      root = ../.;
      fileset = lib.fileset.unions [
        ../package.json
        ../pnpm-lock.yaml
      ];
    };
    fetcherVersion = 5;
    hash = "sha256-p7dW4K5Mt7FaGPjiFlHn37jI0BcDDyaQCkCiFWzB1/Q=";
  };

  # pnpmConfigHook installs with --ignore-scripts. That keeps package.json's
  # postinstall, which calls macOS's codesign, from running here. The app
  # runs on nixpkgs' Electron, never the electron npm package's binary, which
  # that package would download only when something resolves it.
  nativeBuildInputs = [
    nodejs
    pnpm
    pnpmConfigHook
    makeWrapper
  ];

  # `pnpm run build` is electron-builder for macOS; the app ships as source.
  dontBuild = true;

  doCheck = withTests;
  # Electron needs a writable home; the store tests find it through ELECTRON.
  checkPhase = ''
    runHook preCheck
    HOME=$TMPDIR ELECTRON=${lib.getExe electron} pnpm test
    runHook postCheck
  '';

  # The app and its runtime dependencies, without the dev ones. `pnpm prune`
  # looks up package metadata, which isn't there offline, so reinstall just
  # the production dependencies from the lock and the prefetched store.
  installPhase = ''
    runHook preInstall
    rm -rf node_modules
    pnpm install --offline --frozen-lockfile --ignore-scripts --prod
    app=$out/lib/node_modules/${manifest.name}
    mkdir -p $app
    cp -r package.json app node_modules $app/
    makeWrapper ${lib.getExe electron} $out/bin/${manifest.name} \
      --add-flags $app
    runHook postInstall
  '';

  meta = {
    inherit (manifest) description;
    homepage = "https://github.com/kolchurinvv/hovrly-nix-dms-plugin";
    license = lib.licenses.mit;
    mainProgram = manifest.name;
    inherit (electron.meta) platforms;
  };
})
