import sys
from contextlib import contextmanager
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1] / "code"))

from ingestion import loader, manager


@pytest.fixture
def calls(monkeypatch: pytest.MonkeyPatch) -> list[str]:
    calls: list[str] = []

    def step(name: str, result):
        def run(*_args, **_kwargs):
            calls.append(name)
            return result
        return run

    monkeypatch.setattr(manager, "run_agency_pipeline", step("agencies", 1))
    monkeypatch.setattr(manager, "run_spacecraft_pipeline", step("spacecraft", 1))
    monkeypatch.setattr(manager, "run_launches_pipeline", step("launches", 1))
    monkeypatch.setattr(manager, "prepare_mission_records", step("missions", []))
    monkeypatch.setattr(manager, "prepare_mission_relationships", step("relationships", {}))
    monkeypatch.setattr(
        manager,
        "run_incremental_launches_pipeline",
        step("incremental", {"launches": 0, "missions": 0, "relationships": {}}),
    )
    monkeypatch.setattr(manager, "refresh_table_statistics", step("analyze", None))
    return calls


def test_full_load_refreshes_statistics_after_loading(calls: list[str]) -> None:
    manager.run_available_pipelines(raw_launches=[])

    assert calls[-1] == "analyze"
    assert calls.count("analyze") == 1
    assert {"agencies", "spacecraft", "launches", "missions", "relationships"} <= set(calls)


def test_incremental_load_refreshes_statistics_after_loading(calls: list[str]) -> None:
    manager.run_available_pipelines(incremental=True)

    assert calls == ["agencies", "spacecraft", "incremental", "analyze"]


def test_refresh_table_statistics_analyzes_the_loaded_tables(monkeypatch: pytest.MonkeyPatch) -> None:
    queries: list[str] = []

    class Cursor:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def execute(self, query: str) -> None:
            queries.append(query)

        def fetchall(self) -> list:
            return []

    class Connection:
        def cursor(self) -> Cursor:
            return Cursor()

    @contextmanager
    def fake_connection():
        yield Connection()

    monkeypatch.setattr(loader, "database_connection", fake_connection)
    loader.refresh_table_statistics()

    assert len(queries) == 1
    assert queries[0].startswith("ANALYZE TABLE ")
    analyzed = {name.strip() for name in queries[0].removeprefix("ANALYZE TABLE ").split(",")}
    assert {"launches", "missions", "mission_launches", "mission_agencies"} <= analyzed
