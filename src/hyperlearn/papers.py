"""Bibliographie : télécharge les PDF arXiv en local (non versionnés, à cause des licences)."""

from __future__ import annotations

import time
import tomllib
import urllib.request

from .benchmarks import ROOT

CATALOG = ROOT / "papers" / "papers.toml"
PDF_DIR = ROOT / "papers" / "pdf"


def load() -> list[dict]:
    return tomllib.loads(CATALOG.read_text())["paper"]


def link(paper: dict) -> str:
    if "arxiv" in paper:
        return f"https://arxiv.org/abs/{paper['arxiv']}"
    return f"https://doi.org/{paper['doi']}"


def download() -> tuple[int, list[str]]:
    """Renvoie (nombre de PDF présents, liens à ouvrir à la main ou en échec)."""
    PDF_DIR.mkdir(parents=True, exist_ok=True)
    present, manual = 0, []
    for paper in load():
        if "arxiv" not in paper:
            manual.append(link(paper))
            continue
        target = PDF_DIR / f"{paper['arxiv']}.pdf"
        if not target.exists():
            request = urllib.request.Request(  # noqa: S310 - hôte https fixe
                f"https://arxiv.org/pdf/{paper['arxiv']}",
                headers={"User-Agent": "hyperlearn-papers/0.1"},
            )
            try:
                with urllib.request.urlopen(request, timeout=60) as response:  # noqa: S310
                    body = response.read()
            except OSError as error:
                manual.append(f"{link(paper)} ({error})")
                continue
            if not body.startswith(b"%PDF"):
                manual.append(f"{link(paper)} (réponse non PDF)")
                continue
            target.write_bytes(body)
            time.sleep(3)  # politesse demandée par arXiv
        present += 1
    return present, manual
