import re

import pytest

from hyperlearn import benchmarks, papers

CATALOG = benchmarks.load()


@pytest.mark.parametrize("item", CATALOG.values(), ids=lambda b: b.id)
def test_benchmark_entry_is_pinned_and_documented(item):
    assert re.fullmatch(r"[0-9a-f]{40}", item.revision), "révision complète exigée"
    assert item.kind in {"git", "hf"}
    assert item.profile in {"core", "video", "voice", "heavy"}
    assert item.size_mb > 0 and item.license and item.measures


def test_select_accepts_profiles_and_ids_without_duplicates():
    chosen = benchmarks.select(CATALOG, ["core", "mrbench", "code2video"])
    ids = [b.id for b in chosen]
    assert len(ids) == len(set(ids))
    assert {"mrbench", "code2video"} <= set(ids)
    with pytest.raises(benchmarks.BenchmarkError, match="inconnu"):
        benchmarks.select(CATALOG, ["nimporte"])


def test_refuses_to_fill_the_disk(tmp_path, monkeypatch):
    monkeypatch.setattr(benchmarks, "DATA", tmp_path)
    with pytest.raises(benchmarks.BenchmarkError, match="espace insuffisant"):
        benchmarks.check_space([CATALOG["mathdial"]], free_mb=100)


def test_changed_revision_means_not_installed(tmp_path, monkeypatch):
    monkeypatch.setattr(benchmarks, "DATA", tmp_path)
    item = CATALOG["mathdial"]
    assert not item.installed
    item.path.mkdir()
    marker = item.path / benchmarks.MARKER
    marker.write_text('{"repo": "eth-nlped/mathdial", "revision": "ancienne", "files": []}')
    assert not item.installed


def test_papers_have_one_valid_identifier():
    entries = papers.load()
    keys = [p.get("arxiv") or p["doi"] for p in entries]
    assert len(keys) == len(set(keys))
    for paper in entries:
        assert ("arxiv" in paper) != ("doi" in paper)
        if "arxiv" in paper:
            assert re.fullmatch(r"\d{4}\.\d{5}", paper["arxiv"])


def test_papers_readme_lists_every_paper():
    text = (benchmarks.ROOT / "papers" / "README.md").read_text()
    missing = [p["title"] for p in papers.load() if papers.link(p) not in text]
    assert not missing
