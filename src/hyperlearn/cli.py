"""Commande `hyperlearn` : benchmarks, IA par abonnement, articles."""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import anyio

from . import benchmarks, papers
from .providers import PROVIDERS, Provider, ProviderError, ask, child_env


def bench_list(_: argparse.Namespace) -> int:
    for item in benchmarks.load().values():
        mark = "✓" if item.installed else " "
        print(f"[{mark}] {item.profile:<6} {item.id:<26} {item.size_mb:>6} Mo  {item.license}")
        print(f"      {item.measures}")
    print(
        "\nInstaller : hyperlearn bench install core   (ou video, voice, heavy, ou un identifiant)"
    )
    return 0


def bench_install(args: argparse.Namespace) -> int:
    items = benchmarks.select(benchmarks.load(), args.names)
    benchmarks.check_space(items)
    failed = 0
    for item in items:
        print(f"→ {item.id} ({item.size_mb} Mo, licence : {item.license})", flush=True)
        if item.note:
            print(f"  note : {item.note}")
        try:
            benchmarks.install(item)
        except Exception as error:  # noqa: BLE001 - un échec réseau ne doit pas bloquer les autres
            failed += 1
            print(f"  ÉCHEC : {error}", file=sys.stderr)
        else:
            print(f"  ok : {item.path.relative_to(benchmarks.ROOT)}")
    return 1 if failed else 0


def bench_check(_: argparse.Namespace) -> int:
    def attempt(item: benchmarks.Benchmark) -> str | None:
        try:
            benchmarks.check_upstream(item)
        except Exception as error:  # noqa: BLE001 - on rapporte toutes les sources cassées
            return str(error)
        return None

    items = list(benchmarks.load().values())
    with ThreadPoolExecutor(4) as pool:
        results = list(pool.map(attempt, items))
    for item, error in zip(items, results, strict=True):
        print(f"{'ÉCHEC' if error else 'ok':<6} {item.id}{f' : {error}' if error else ''}")
    return 1 if any(results) else 0


def _chosen(args: argparse.Namespace) -> list[Provider]:
    if unknown := set(args.names) - set(PROVIDERS):
        raise ProviderError(
            f"IA inconnue : {', '.join(sorted(unknown))} (choix : {', '.join(PROVIDERS)})"
        )
    return [PROVIDERS[n] for n in args.names] or list(PROVIDERS.values())


def _confirm(question: str, yes: bool) -> bool:
    if yes:
        return True
    if not sys.stdin.isatty():
        print(f"{question} ignoré (pas de terminal ; ajoute --yes)")
        return False
    return input(f"{question} [o/N] ").strip().lower() in {"o", "oui", "y", "yes"}


def ai_status(args: argparse.Namespace) -> int:
    for p in _chosen(args):
        binary = p.find()
        if not binary:
            state = "absent       → hyperlearn ai install " + p.name
        elif not p.status:
            state = "installé     → connexion à vérifier avec : hyperlearn ai ping " + p.name
        else:
            state = _status(p, binary)
        print(f"{p.name:<9} {p.label:<24} {state}")
    return 0


def _status(p: Provider, binary: str) -> str:
    try:
        # Sortie jamais affichée : elle contient l'adresse courriel du compte.
        result = subprocess.run(  # noqa: S603
            [binary, *p.status],
            capture_output=True,
            stdin=subprocess.DEVNULL,
            env=child_env(p),
            timeout=20,
        )
    except subprocess.TimeoutExpired:
        return "installé     → état inconnu (délai dépassé)"
    if p.name == "opencode":
        return "installé     → fournisseurs connectés : opencode auth list"
    return "connecté" if result.returncode == 0 else f"non connecté → hyperlearn ai login {p.name}"


def ai_install(args: argparse.Namespace) -> int:
    failed = 0
    for p in _chosen(args):
        if p.find():
            print(f"{p.name} : déjà installé")
        elif not p.npm_package or not shutil.which("npm"):
            print(f"{p.name} : installation manuelle, voir {p.install}")
        elif _confirm(f"npm install -g {p.npm_package} ?", args.yes):
            command = ["npm", "install", "-g", p.npm_package]
            failed += subprocess.run(command).returncode != 0  # noqa: S603
    return 1 if failed else 0


def ai_login(args: argparse.Namespace) -> int:
    failed = 0
    for p in _chosen(args):
        if not (binary := p.find()):
            print(f"{p.name} : absent, ignoré")
        elif args.names or _confirm(f"Ouvrir la connexion {p.label} ?", False):
            failed += subprocess.run([binary, *p.login], env=child_env(p)).returncode != 0  # noqa: S603
    return 1 if failed else 0


def ai_ping(args: argparse.Namespace) -> int:
    async def run() -> int:
        failed = 0

        async def one(p: Provider) -> None:
            nonlocal failed
            try:
                reply = await ask(p, "Réponds exactement : ok", args.model, timeout=60)
                print(f"{p.name:<9} ok : {reply.text[:80]!r}")
            except ProviderError as error:
                failed += 1
                print(f"{p.name:<9} ÉCHEC : {error}")

        async with anyio.create_task_group() as group:
            for p in _chosen(args):
                if args.names or p.find():
                    group.start_soon(one, p)
        return 1 if failed else 0

    return anyio.run(run)


def papers_list(_: argparse.Namespace) -> int:
    for paper in papers.load():
        print(f"{paper['year']}  {paper['title']}\n      {papers.link(paper)}")
    return 0


def papers_download(_: argparse.Namespace) -> int:
    present, manual = papers.download()
    print(f"{present} PDF dans {papers.PDF_DIR.relative_to(benchmarks.ROOT)}")
    for item in manual:
        print(f"À ouvrir à la main : {item}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="hyperlearn", description=__doc__)
    groups = parser.add_subparsers(required=True, metavar="commande")

    bench = groups.add_parser("bench", help="benchmarks").add_subparsers(required=True)
    bench.add_parser("list", help="catalogue et état").set_defaults(run=bench_list)
    install = bench.add_parser("install", help="installer un profil ou un benchmark")
    install.add_argument("names", nargs="+", help="core, video, voice, heavy ou un identifiant")
    install.set_defaults(run=bench_install)
    bench.add_parser("check", help="sources en ligne").set_defaults(run=bench_check)

    ai = groups.add_parser("ai", help="IA par abonnement").add_subparsers(required=True)
    for name, run, text in (
        ("status", ai_status, "CLI installées et connectées"),
        ("install", ai_install, "installer les CLI manquantes"),
        ("login", ai_login, "se connecter à ses abonnements"),
        ("ping", ai_ping, "envoyer un vrai message court"),
    ):
        command = ai.add_parser(name, help=text)
        command.add_argument("names", nargs="*", metavar="ia", help=", ".join(PROVIDERS))
        command.set_defaults(run=run)
        if name == "install":
            command.add_argument("--yes", action="store_true", help="ne pas demander confirmation")
        if name == "ping":
            command.add_argument("--model", help="modèle à utiliser")

    paper = groups.add_parser("papers", help="articles").add_subparsers(required=True)
    paper.add_parser("list", help="liste").set_defaults(run=papers_list)
    paper.add_parser("download", help="PDF arXiv en local").set_defaults(run=papers_download)
    return parser


def main() -> int:
    args = build_parser().parse_args()
    try:
        return args.run(args)
    except (benchmarks.BenchmarkError, ProviderError) as error:
        print(f"Erreur : {error}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    sys.exit(main())
