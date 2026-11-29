import sys
from contextlib import contextmanager
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1] / "code"))

from ingestion import loader


class FakeCursor:
    def __init__(self) -> None:
        self.queries: list[str] = []
        self.values: list = []
        self.rowcount = 0

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def executemany(self, query: str, values: list) -> None:
        self.queries.append(query)
        self.values = values
        self.rowcount = len(values)


class FakeConnection:
    def __init__(self, cursor: FakeCursor) -> None:
        self._cursor = cursor

    def begin(self) -> None:
        pass

    def commit(self) -> None:
        pass

    def rollback(self) -> None:
        pass

    def cursor(self) -> FakeCursor:
        return self._cursor


@pytest.fixture
def cursor(monkeypatch: pytest.MonkeyPatch) -> FakeCursor:
    cursor = FakeCursor()

    @contextmanager
    def fake_connection():
        yield FakeConnection(cursor)

    monkeypatch.setattr(loader, "database_connection", fake_connection)
    return cursor


def test_mission_agencies_store_no_role_for_launch_library_2(cursor: FakeCursor) -> None:
    loader.load_mission_agencies([("155", "44")])

    query = " ".join(cursor.queries[0].split())
    # LL2 has no role, so the 'Primary' default must not be stored
    assert "INSERT INTO mission_agencies (mission_id, agency_id, role)" in query
    assert "SELECT missions.mission_id, agencies.agency_id, NULL" in query
    # a rerun clears the 'Primary' that earlier loads stored
    assert "ON DUPLICATE KEY UPDATE role = NULL" in query
    # the query takes the agency's source ID first, then the mission's
    assert cursor.values == [("44", "155")]
