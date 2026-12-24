"""Catalogue et installation des benchmarks, à des révisions figées."""

from __future__ import annotations

import json
import shutil
import subprocess
import tomllib
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / "benchmarks" / "registry.toml"
DATA = ROOT / "benchmarks" / "data"
MARKER = ".hyperlearn.json"
FREE_SPACE_MARGIN_MB = 3000


class BenchmarkError(RuntimeError):
    pass


@dataclass(frozen=True)
class Benchmark:
    id: str
    title: str
    profile: str
    measures: str
    kind: str  # "git" ou "hf"
    repo: str
    revision: str
    size_mb: int
    license: str
    paper: str = ""
    files: tuple[str, ...] = ()
    note: str = ""

    @property
    def path(self) -> Path:
        return DATA / self.id

    @property
    def url(self) -> str:
        if self.kind == "git":
            return f"https://github.com/{self.repo}"
        return f"https://huggingface.co/datasets/{self.repo}"

    @property
    def installed(self) -> bool:
        try:
            marker = json.loads((self.path / MARKER).read_text())
        except (OSError, json.JSONDecodeError):
            return False
        return marker == self._marker()

    def _marker(self) -> dict:
        return {"repo": self.repo, "revision": self.revision, "files": list(self.files)}


def load(path: Path = REGISTRY) -> dict[str, Benchmark]:
    entries = tomllib.loads(path.read_text())["benchmark"]
    items = [Benchmark(**(e | {"files": tuple(e.get("files", ()))})) for e in entries]
    catalog = {b.id: b for b in items}
    if len(catalog) != len(items):
        raise BenchmarkError("identifiant en double dans registry.toml")
    return catalog


def select(catalog: dict[str, Benchmark], names: Iterable[str]) -> list[Benchmark]:
    """Accepte des identifiants de benchmark et des noms de profil."""
    chosen: dict[str, Benchmark] = {}
    for name in names:
        matches = [b for b in catalog.values() if name in (b.id, b.profile)]
        if not matches:
            raise BenchmarkError(f"inconnu : {name!r} (voir `hyperlearn bench list`)")
        chosen |= {b.id: b for b in matches}
    return list(chosen.values())


def check_space(items: list[Benchmark], free_mb: float | None = None) -> None:
    needed = sum(b.size_mb for b in items if not b.installed)
    if free_mb is None:
        free_mb = shutil.disk_usage(ROOT).free / 1e6
    if needed and free_mb - needed < FREE_SPACE_MARGIN_MB:
        raise BenchmarkError(
            f"espace insuffisant : {needed} Mo à télécharger, {free_mb:.0f} Mo libres "
            f"(on garde {FREE_SPACE_MARGIN_MB} Mo de marge)"
        )


def _git(*args: str, cwd: Path | None = None) -> str:
    result = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)  # noqa: S603, S607
    if result.returncode:
        raise BenchmarkError(f"git {args[0]} : {result.stderr.strip()[-400:]}")
    return result.stdout


def install(item: Benchmark) -> None:
    if item.installed:
        return
    item.path.mkdir(parents=True, exist_ok=True)
    if item.kind == "git":
        if not (item.path / ".git").exists():
            _git("init", "--quiet", cwd=item.path)
        _git("fetch", "--quiet", "--depth=1", f"{item.url}.git", item.revision, cwd=item.path)
        _git("checkout", "--quiet", "--detach", item.revision, cwd=item.path)
    else:
        from huggingface_hub import snapshot_download

        snapshot_download(
            item.repo,
            repo_type="dataset",
            revision=item.revision,
            allow_patterns=list(item.files) or None,
            local_dir=item.path,
        )
    (item.path / MARKER).write_text(json.dumps(item._marker()))


def check_upstream(item: Benchmark) -> None:
    """Vérifie que la révision figée existe toujours en ligne, sans la télécharger."""
    if item.kind == "git":
        import tempfile

        with tempfile.TemporaryDirectory() as folder:
            _git("init", "--quiet", "--bare", cwd=Path(folder))
            _git(
                *("fetch", "--quiet", "--depth=1", "--filter=tree:0"),
                *(f"{item.url}.git", item.revision),
                cwd=Path(folder),
            )
        return
    from fnmatch import fnmatch

    from huggingface_hub import HfApi

    files = HfApi().list_repo_files(item.repo, repo_type="dataset", revision=item.revision)
    for pattern in item.files:
        if not any(fnmatch(name, pattern) for name in files):
            raise BenchmarkError(f"{item.repo} : aucun fichier ne correspond à {pattern!r}")
